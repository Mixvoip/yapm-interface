/**
 * JSON-serialized WebAuthn types (W3C WebAuthn Level 3).
 * These represent the wire format where binary data is base64url-encoded strings.
 */

export type PublicKeyCredentialDescriptorJSON = {
  id: string;
  type: "public-key";
  transports?: ("ble" | "hybrid" | "internal" | "nfc" | "usb")[];
};

export type PublicKeyCredentialCreationOptionsJSON = {
  rp: {
    name: string;
    id?: string;
  };
  user: {
    id: string;
    name: string;
    displayName: string;
  };
  challenge: string;
  pubKeyCredParams: {
    type: "public-key";
    alg: number;
  }[];
  timeout?: number;
  excludeCredentials?: PublicKeyCredentialDescriptorJSON[];
  authenticatorSelection?: AuthenticatorSelectionCriteria;
  attestation?: AttestationConveyancePreference;
  extensions?: Record<string, unknown>;
};

export type PublicKeyCredentialRequestOptionsJSON = {
  challenge: string;
  timeout?: number;
  rpId?: string;
  allowCredentials?: PublicKeyCredentialDescriptorJSON[];
  userVerification?: UserVerificationRequirement;
  extensions?: Record<string, unknown>;
};

export type SerializedRegistrationCredential = {
  id: string;
  rawId: string;
  type: string;
  response: {
    clientDataJSON: string;
    attestationObject: string;
  };
};

export type SerializedAuthenticationCredential = {
  id: string;
  rawId: string;
  type: string;
  response: {
    clientDataJSON: string;
    authenticatorData: string;
    signature: string;
    userHandle: string | null;
  };
};
