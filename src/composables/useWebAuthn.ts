import { Notify } from "quasar";
import WebAuthnService from "src/services/WebAuthnService";
import type { WebAuthnCredential } from "src/types/WebAuthn/WebAuthnCredential";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import {
  createCredential,
  deserializeCreationOptions,
  deserializeRequestOptions,
  getCredential,
  getCredentialWithPrf,
  getCredentialWithSinglePrf,
  isWebAuthnSupported,
  serializeAuthenticationCredential,
  serializeRegistrationCredential,
} from "src/utils/webauthn";
import type { AuthMaterial } from "stores/auth-store";
import { useAuthStore } from "stores/auth-store";
import { ref } from "vue";

export function useWebAuthn() {
  const authStore = useAuthStore();

  /* ============= REFS ============ */
  const isPasskeyAvailable = ref(false);
  const hasRegisteredPasskeys = ref(false);
  const registeredCredentials = ref<WebAuthnCredential[]>([]);
  const isLoading = ref(false);

  /* =========== METHODS =========== */

  function checkAvailability(): void {
    isPasskeyAvailable.value = isWebAuthnSupported();
  }

  async function loadCredentials(): Promise<void> {
    try {
      const res = await WebAuthnService.getCredentials();
      registeredCredentials.value = res.data;
      hasRegisteredPasskeys.value = res.data.length > 0;
      authStore.hasPasskeys = res.data.length > 0;
    } catch (error) {
      console.error("Failed to load WebAuthn credentials:", error);
    }
  }

  /**
   * Register a new passkey.
   * Requires the user's master password to decrypt the private key,
   * then re-encrypts it with the PRF-derived key.
   */
  async function registerPasskey(userPassword: string, name: string, cacheOnUse: boolean): Promise<void> {
    isLoading.value = true;

    try {
      // 1. Get registration options from server
      const optionsRes = await WebAuthnService.getRegistrationOptions();
      const { publicKeyOptions, prfSalt, userKeys } = optionsRes.data;

      // 2. Verify master password before starting the WebAuthn ceremony
      const privateKey = await encryptionService.decryptUserPrivateKey(
        userPassword,
        userKeys.privateKey,
        userKeys.nonce,
        userKeys.salt
      );

      // 3. Create credential with PRF eval in a single ceremony
      const creationOptions = deserializeCreationOptions(publicKeyOptions);
      const prfSaltBuffer = encryptionService.base64ToUint8Array(prfSalt);
      const { credential, prfOutput } = await createCredential(creationOptions, prfSaltBuffer);

      // 4. Get PRF output — use create result if available, otherwise fall back
      // to a get ceremony (needed for authenticators like Windows Hello and CTAP2
      // security keys that only support PRF/hmac-secret during getAssertion)
      let finalPrfOutput: ArrayBuffer;
      if (prfOutput) {
        finalPrfOutput = prfOutput;
      } else {
        try {
          const requestOptions: PublicKeyCredentialRequestOptions = {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rpId: publicKeyOptions.rp.id,
            allowCredentials: [{ id: credential.rawId, type: "public-key" as const }],
            userVerification: "discouraged",
          };
          const prfResult = await getCredentialWithSinglePrf(requestOptions, prfSaltBuffer);
          finalPrfOutput = prfResult.prfOutput;
        } catch {
          throw new Error(
            "This authenticator does not support the PRF extension. Please use a different passkey provider."
          );
        }
      }

      // 5. Derive key from PRF output and re-encrypt private key
      const prfDerivedKey = await encryptionService.deriveKeyFromPrf(new Uint8Array(finalPrfOutput));

      // 6. Re-encrypt private key with PRF-derived key
      const { encryptedPrivateKey, nonce: prfNonce } = await encryptionService.encryptPrivateKeyWithPrf(
        privateKey,
        prfDerivedKey
      );

      // 7. Complete registration on server
      const encryptedPassword = await encryptionService.encryptForServer(userPassword);
      await WebAuthnService.completeRegistration({
        credential: serializeRegistrationCredential(credential),
        name,
        cacheOnUse,
        prfSalt,
        prfEncryptedPrivateKey: encryptedPrivateKey,
        prfPrivateKeyNonce: prfNonce,
        encryptedPassword,
      });

      Notify.create({
        type: "positive",
        message: "Passkey registered successfully",
        position: NOTIFICATION_POSITION,
        timeout: 3000,
      });

      await loadCredentials();
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Login with a passkey (unauthenticated flow).
   * Returns the PRF-derived key as AuthMaterial for caching.
   */
  async function loginWithPasskey(email: string): Promise<void> {
    isLoading.value = true;

    try {
      // 1. Get login options from server
      const optionsRes = await WebAuthnService.getLoginOptions(email);
      const { sessionToken, publicKeyOptions, prfSalts } = optionsRes.data;

      // 2. Authenticate with passkey
      const requestOptions = deserializeRequestOptions(publicKeyOptions);
      const { credential } = await getCredentialWithPrf(requestOptions, prfSalts);

      // 3. Complete login on server
      const loginRes = await WebAuthnService.completeLogin({
        sessionToken,
        credential: serializeAuthenticationCredential(credential),
      });

      // 4. Set up auth state with tokens
      await authStore.loginWithTokens(loginRes.data);
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Login with a discoverable passkey (usernameless flow).
   * No email required — the browser shows all resident credentials for the RP.
   * No PRF is used since we don't know which credential will be selected.
   */
  async function loginWithDiscoverablePasskey(): Promise<void> {
    isLoading.value = true;

    try {
      // 1. Get discoverable login options (no email needed)
      const optionsRes = await WebAuthnService.getDiscoverableLoginOptions();
      const { sessionToken, publicKeyOptions } = optionsRes.data;

      // 2. Authenticate with passkey (no PRF — we don't have salts)
      const requestOptions = deserializeRequestOptions(publicKeyOptions);
      const credential = await getCredential(requestOptions);

      // 3. Complete login on server
      const loginRes = await WebAuthnService.completeLogin({
        sessionToken,
        credential: serializeAuthenticationCredential(credential),
      });

      // 4. Set up auth state with tokens
      await authStore.loginWithTokens(loginRes.data);
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Authenticate with a passkey for sensitive operations (authenticated flow).
   * Returns AuthMaterial with the PRF-derived key.
   */
  async function authenticateWithPasskey(): Promise<AuthMaterial> {
    // 1. Get authentication options (authenticated, includes PRF salts and settings)
    const optionsRes = await WebAuthnService.getAuthenticationOptions();
    const { publicKeyOptions, prfSalts, credentialSettings } = optionsRes.data;

    // 2. Authenticate with passkey + PRF
    const requestOptions = deserializeRequestOptions(publicKeyOptions);
    const { prfOutput, credentialIdBase64url } = await getCredentialWithPrf(requestOptions, prfSalts);

    // 3. Derive key from PRF output
    const prfDerivedKey = await encryptionService.deriveKeyFromPrf(new Uint8Array(prfOutput));

    // 4. Look up the credential's cache setting (keyed by same base64url credential ID)
    const cacheOnUse = credentialSettings[credentialIdBase64url]?.cacheOnUse ?? true;

    return {
      method: "prf",
      prfDerivedKey,
      credentialId: credentialIdBase64url,
      cacheOnUse,
    };
  }

  async function deleteCredential(id: string, userPassword: string): Promise<void> {
    isLoading.value = true;

    try {
      const encryptedPassword = await encryptionService.encryptForServer(userPassword);
      await WebAuthnService.deleteCredential(id, encryptedPassword);

      Notify.create({
        type: "positive",
        message: "Passkey deleted successfully",
        position: NOTIFICATION_POSITION,
        timeout: 3000,
      });

      await loadCredentials();
    } finally {
      isLoading.value = false;
    }
  }

  async function toggleCacheOnUse(id: string, cacheOnUse: boolean): Promise<void> {
    await WebAuthnService.patchCredential(id, { cacheOnUse });
    await loadCredentials();

    Notify.create({
      type: "positive",
      message: "Passkey settings updated successfully",
      position: NOTIFICATION_POSITION,
      timeout: 3000,
    });
  }

  return {
    isPasskeyAvailable,
    hasRegisteredPasskeys,
    registeredCredentials,
    isLoading,

    checkAvailability,
    loadCredentials,
    registerPasskey,
    loginWithPasskey,
    loginWithDiscoverablePasskey,
    authenticateWithPasskey,
    deleteCredential,
    toggleCacheOnUse,
  };
}
