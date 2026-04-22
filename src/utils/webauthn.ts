/**
 * WebAuthn browser ceremony helpers.
 * Pure functions wrapping navigator.credentials with PRF extension support.
 */

import type {
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialDescriptorJSON,
  PublicKeyCredentialRequestOptionsJSON,
  SerializedAuthenticationCredential,
  SerializedRegistrationCredential,
} from "src/types/WebAuthn/WebAuthnJson";

// ============================
// BASE64URL HELPERS
// ============================

export function base64urlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64urlDecode(base64url: string): ArrayBuffer {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function base64ToBase64url(base64: string): string {
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ============================
// BROWSER SUPPORT CHECK
// ============================

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator.credentials !== "undefined"
  );
}

// ============================
// DESERIALIZATION (JSON -> browser objects)
// ============================

export function deserializeCreationOptions(
  options: PublicKeyCredentialCreationOptionsJSON
): PublicKeyCredentialCreationOptions {
  return {
    ...options,
    challenge: base64urlDecode(options.challenge),
    user: {
      ...options.user,
      id: base64urlDecode(options.user.id),
    },
    excludeCredentials: options.excludeCredentials?.map((cred: PublicKeyCredentialDescriptorJSON) => ({
      ...cred,
      id: base64urlDecode(cred.id),
    })),
  } as PublicKeyCredentialCreationOptions;
}

export function deserializeRequestOptions(
  options: PublicKeyCredentialRequestOptionsJSON
): PublicKeyCredentialRequestOptions {
  return {
    ...options,
    challenge: base64urlDecode(options.challenge),
    allowCredentials: options.allowCredentials?.map((cred: PublicKeyCredentialDescriptorJSON) => ({
      ...cred,
      id: base64urlDecode(cred.id),
    })),
  } as PublicKeyCredentialRequestOptions;
}

// ============================
// SERIALIZATION (browser objects -> JSON for server)
// ============================

export function serializeRegistrationCredential(credential: PublicKeyCredential): SerializedRegistrationCredential {
  const response = credential.response as AuthenticatorAttestationResponse;

  return {
    id: credential.id,
    rawId: base64urlEncode(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: base64urlEncode(response.clientDataJSON),
      attestationObject: base64urlEncode(response.attestationObject),
    },
  };
}

export function serializeAuthenticationCredential(
  credential: PublicKeyCredential
): SerializedAuthenticationCredential {
  const response = credential.response as AuthenticatorAssertionResponse;

  return {
    id: credential.id,
    rawId: base64urlEncode(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: base64urlEncode(response.clientDataJSON),
      authenticatorData: base64urlEncode(response.authenticatorData),
      signature: base64urlEncode(response.signature),
      userHandle: response.userHandle ? base64urlEncode(response.userHandle) : null,
    },
  };
}

// ============================
// CREDENTIAL CREATION (Registration)
// ============================

interface CreateCredentialResult {
  credential: PublicKeyCredential;
  prfSupported: boolean;
  prfOutput: ArrayBuffer | null;
}

export async function createCredential(
  options: PublicKeyCredentialCreationOptions,
  prfSalt?: BufferSource
): Promise<CreateCredentialResult> {
  const prfExtension: Record<string, unknown> = prfSalt ? { eval: { first: prfSalt } } : {};

  const createOptions: CredentialCreationOptions = {
    publicKey: {
      ...options,
      extensions: {
        ...((options as { extensions?: Record<string, unknown> }).extensions ?? {}),
        prf: prfExtension,
      } as AuthenticationExtensionsClientInputs,
    },
  };

  const credential = (await navigator.credentials.create(createOptions)) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Credential creation was cancelled or failed.");
  }

  const extensions = credential.getClientExtensionResults() as {
    prf?: { enabled?: boolean; results?: { first?: ArrayBuffer } };
  };
  const prfSupported = extensions.prf?.enabled === true;
  const prfOutput = extensions.prf?.results?.first ?? null;

  return { credential, prfSupported, prfOutput };
}

// ============================
// CREDENTIAL ASSERTION (Authentication with PRF)
// ============================

interface GetCredentialWithPrfResult {
  credential: PublicKeyCredential;
  prfOutput: ArrayBuffer;
  credentialIdBase64url: string;
}

export async function getCredentialWithPrf(
  options: PublicKeyCredentialRequestOptions,
  prfSalts: Record<string, string>
): Promise<GetCredentialWithPrfResult> {
  // Build PRF eval inputs per credential.
  // Salts arrive from the backend in standard base64 (PHP base64_encode),
  // so we convert to base64url before decoding to binary.
  const evalByCredential: Record<string, { first: BufferSource }> = {};
  for (const [credId, salt] of Object.entries(prfSalts)) {
    evalByCredential[credId] = {
      first: base64urlDecode(base64ToBase64url(salt)),
    };
  }

  const getOptions: CredentialRequestOptions = {
    publicKey: {
      ...options,
      extensions: {
        prf: {
          evalByCredential,
        },
      } as AuthenticationExtensionsClientInputs,
    },
  };

  const credential = (await navigator.credentials.get(getOptions)) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Authentication was cancelled or failed.");
  }

  const extensions = credential.getClientExtensionResults() as {
    prf?: { results?: { first?: ArrayBuffer } };
  };

  const prfOutput = extensions.prf?.results?.first;
  if (!prfOutput) {
    throw new Error("PRF extension did not return a result. This authenticator may not support PRF.");
  }

  return {
    credential,
    prfOutput,
    credentialIdBase64url: credential.id,
  };
}

// ============================
// CREDENTIAL ASSERTION (Authentication without PRF)
// ============================

/**
 * Get a credential without PRF extension.
 * Used for discoverable credential login where we don't know the credential
 * ahead of time and thus can't provide PRF salts.
 */
export async function getCredential(options: PublicKeyCredentialRequestOptions): Promise<PublicKeyCredential> {
  const getOptions: CredentialRequestOptions = {
    publicKey: options,
  };

  const credential = (await navigator.credentials.get(getOptions)) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Authentication was cancelled or failed.");
  }

  return credential;
}

/**
 * Get a credential with PRF using a single salt.
 * Used as fallback during registration when the authenticator supports PRF
 * but cannot evaluate it during create (e.g. CTAP2 security keys).
 */
export async function getCredentialWithSinglePrf(
  options: PublicKeyCredentialRequestOptions,
  prfSalt: BufferSource
): Promise<GetCredentialWithPrfResult> {
  const getOptions: CredentialRequestOptions = {
    publicKey: {
      ...options,
      extensions: {
        prf: {
          eval: {
            first: prfSalt,
          },
        },
      } as AuthenticationExtensionsClientInputs,
    },
  };

  const credential = (await navigator.credentials.get(getOptions)) as PublicKeyCredential | null;

  if (!credential) {
    throw new Error("Authentication was cancelled or failed.");
  }

  const extensions = credential.getClientExtensionResults() as {
    prf?: { results?: { first?: ArrayBuffer } };
  };

  const prfOutput = extensions.prf?.results?.first;
  if (!prfOutput) {
    throw new Error("PRF extension did not return a result. This authenticator may not support PRF.");
  }

  return {
    credential,
    prfOutput,
    credentialIdBase64url: credential.id,
  };
}
