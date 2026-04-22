import { AxiosError } from "axios";
import { Notify } from "quasar";
import { useWebAuthn } from "src/composables/useWebAuthn";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import PasswordService from "src/services/PasswordService";
import type { TotpConfig } from "src/types/Totp/TotpConfig";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";
import type { UserKeys } from "src/types/WebAuthn/UserKeys";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { generateTotpCode } from "src/utils/totp";
import type { AuthMaterial } from "stores/auth-store";
import { useAuthStore } from "stores/auth-store";
import { computed, ref } from "vue";

export interface SensitiveData {
  username: string | null;
  password: string;
}

export interface PasswordAccessOptions {
  title?: string;
  subtitle?: string;
  onSuccess?: (data: SensitiveData) => void;
  onError?: (error: Error) => void;
}

export interface CopyOperationOptions {
  title?: string;
  subtitle?: string;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export interface CustomOperationOptions {
  title?: string;
  subtitle?: string;
  allowCaching?: boolean;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export interface TotpAccessOptions {
  title?: string;
  subtitle?: string;
  onSuccess?: (data: TotpConfig) => void;
  onError?: (error: Error) => void;
}

type OperationType = "read" | "copy-password" | "copy-username" | "totp" | "copy-totp" | "custom";

interface PendingReadOperation {
  type: "read";
  passwordId: string;
  options: PasswordAccessOptions;
  resolve: (value: SensitiveData) => void;
  reject: (error: Error) => void;
}

interface PendingCopyOperation {
  type: "copy-password" | "copy-username" | "copy-totp";
  passwordId: string;
  options: CopyOperationOptions;
  resolve: (value: void) => void;
  reject: (error: Error) => void;
}

interface PendingTotpOperation {
  type: "totp";
  passwordId: string;
  options: TotpAccessOptions;
  resolve: (value: TotpConfig) => void;
  reject: (error: Error) => void;
}

interface PendingCustomOperation {
  type: "custom";
  operationId: string;
  options: CustomOperationOptions;
  customHandler: (authMaterial: AuthMaterial) => Promise<void>;
  resolve: (value: void) => void;
  reject: (error: Error) => void;
}

type PendingOperation = PendingReadOperation | PendingCopyOperation | PendingTotpOperation | PendingCustomOperation;

/**
 * Build an AuthenticationData request payload from AuthMaterial.
 * Password path: encrypts password for server transport.
 * PRF path: encrypts PRF-derived key for server transport.
 */
export async function buildAuthData(material: AuthMaterial): Promise<AuthenticationData> {
  if (material.method === "password") {
    const encryptedPassword = await encryptionService.encryptForServer(material.password);
    return { encryptedPassword };
  }

  const prfKeyBase64 = encryptionService.uint8ArrayToBase64(material.prfDerivedKey);
  const encrypted = await encryptionService.encryptForServer(prfKeyBase64);
  return {
    prfData: {
      credentialId: material.credentialId,
      encryptedData: encrypted.encryptedData,
      clientPublicKey: encrypted.clientPublicKey,
      nonce: encrypted.nonce,
    },
  };
}

/**
 * Decrypt the user's private key using the appropriate auth method.
 */
export async function decryptPrivateKey(userKeys: UserKeys, authMaterial: AuthMaterial): Promise<string> {
  if (userKeys.authMethod === "prf" && authMaterial.method === "prf") {
    return encryptionService.decryptUserPrivateKeyWithPrf(
      authMaterial.prfDerivedKey,
      userKeys.privateKey,
      userKeys.nonce
    );
  }
  if (userKeys.authMethod === "password" && authMaterial.method === "password") {
    return encryptionService.decryptUserPrivateKey(
      authMaterial.password,
      userKeys.privateKey,
      userKeys.nonce,
      userKeys.salt
    );
  }
  throw new Error(`Auth method mismatch: sent ${authMaterial.method}, got ${userKeys.authMethod}`);
}

export function usePasswordAccess() {
  const authStore = useAuthStore();
  const webAuthn = useWebAuthn();

  const isDialogOpen = ref(false);
  const isLoading = ref(false);
  const isLoadingSensitiveData = ref(false);
  const isLoadingTotpData = ref(false);
  const currentPasswordId = ref("");
  const pendingOperation = ref<PendingOperation | null>(null);
  const showPasskeyOption = ref(false);
  const passkeyLoading = ref(false);

  /**
   * Try to execute operation using cached auth material (password or PRF key).
   */
  async function tryWithCachedAuth(): Promise<boolean> {
    try {
      // Try generalized auth material cache first
      const cachedMaterial = await authStore.getCachedAuthMaterial();
      if (cachedMaterial !== null) {
        setOperationLoading(true);
        await executeCurrentOperation(cachedMaterial);
        pendingOperation.value = null;
        return true;
      }

      // Fall back to legacy password cache
      const cachedPassword = await authStore.getCachedPassword();
      if (cachedPassword !== null) {
        setOperationLoading(true);
        await executeCurrentOperation({ method: "password", password: cachedPassword });
        pendingOperation.value = null;
        return true;
      }

      return false;
    } catch (error) {
      console.error("Failed to execute with cached auth:", error);

      if (error instanceof AxiosError && error.response?.status === 401) {
        authStore.clearAuthMaterialCache();
        authStore.clearPasswordCache();
      }
      throw error;
    } finally {
      isLoadingSensitiveData.value = false;
      isLoadingTotpData.value = false;
    }
  }

  /**
   * Try automatic passkey authentication.
   * Returns true if successful, false if cancelled/failed.
   */
  async function tryPasskeyAuth(): Promise<boolean> {
    try {
      setOperationLoading(true);
      const operation = pendingOperation.value;
      const material = await webAuthn.authenticateWithPasskey();
      await executeCurrentOperation(material);

      // Cache the PRF key if both the operation and the passkey allow it
      const operationAllowsCaching = operation?.type !== "custom" || operation.options.allowCaching !== false;
      const passkeyAllowsCaching = material.method === "prf" && material.cacheOnUse;
      if (operationAllowsCaching && passkeyAllowsCaching) {
        await authStore.cacheAuthMaterial(material, 10);
      }

      pendingOperation.value = null;
      return true;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "NotAllowedError")) {
        Notify.create({
          type: "negative",
          message: "Passkey authentication failed. Please try again or use your password.",
          position: NOTIFICATION_POSITION,
        });
      }
      return false;
    } finally {
      isLoadingSensitiveData.value = false;
      isLoadingTotpData.value = false;
    }
  }

  /**
   * Resolve auth: try cache → try passkey → show dialog.
   */
  async function resolveAuth(allowCaching: boolean): Promise<void> {
    // Defensively reset loading states from any previous operation
    isLoading.value = false;
    isLoadingSensitiveData.value = false;
    isLoadingTotpData.value = false;
    passkeyLoading.value = false;

    if (allowCaching) {
      try {
        const cached = await tryWithCachedAuth();
        if (cached) return;
      } catch {
        // Cache was invalid, continue to passkey/dialog
      }
    }

    // Try passkey authentication if user has passkeys registered
    if (authStore.hasPasskeys) {
      const passkeySuccess = await tryPasskeyAuth();
      if (passkeySuccess) return;

      // Passkey was cancelled — show dialog with passkey fallback option
      showPasskeyOption.value = true;
    }

    isDialogOpen.value = true;
  }

  function setOperationLoading(value: boolean) {
    const type = pendingOperation.value?.type;
    if (type === "totp" || type === "copy-totp") {
      isLoadingTotpData.value = value;
    } else if (type === "read" || type?.startsWith("copy")) {
      isLoadingSensitiveData.value = value;
    }
  }

  /**
   * Execute the current pending operation with auth material.
   */
  async function executeCurrentOperation(authMaterial: AuthMaterial): Promise<void> {
    if (pendingOperation.value === null) {
      throw new Error("No pending operation");
    }

    const operation = pendingOperation.value;

    switch (operation.type) {
      case "read": {
        const sensitiveData = await loadSensitiveData(operation.passwordId, authMaterial);
        operation.options.onSuccess?.(sensitiveData);
        operation.resolve(sensitiveData);
        break;
      }

      case "copy-password": {
        const passwordData = await loadSensitiveData(operation.passwordId, authMaterial);
        await copyToClipboard(passwordData.password, "Password");
        operation.options.onSuccess?.();
        operation.resolve();
        break;
      }

      case "copy-username": {
        const usernameData = await loadSensitiveData(operation.passwordId, authMaterial);
        if (usernameData.username !== null) {
          await copyToClipboard(usernameData.username, "Username");
          operation.options.onSuccess?.();
        } else {
          Notify.create({
            type: "warning",
            message: "No username available for this entry",
            position: NOTIFICATION_POSITION,
            timeout: 2000,
          });
        }
        operation.resolve();
        break;
      }

      case "totp": {
        const totpData = await loadTotpData(operation.passwordId, authMaterial);
        operation.options.onSuccess?.(totpData);
        operation.resolve(totpData);
        break;
      }

      case "copy-totp": {
        const totpConfig = await loadTotpData(operation.passwordId, authMaterial);
        const code = generateTotpCode(totpConfig);
        await copyToClipboard(code, "TOTP code");
        operation.options.onSuccess?.();
        operation.resolve();
        break;
      }

      case "custom": {
        await operation.customHandler(authMaterial);
        operation.options.onSuccess?.();
        operation.resolve();
        break;
      }
    }
  }

  /**
   * Load and decrypt sensitive data using auth material.
   */
  async function loadSensitiveData(passwordId: string, authMaterial: AuthMaterial): Promise<SensitiveData> {
    const authData = await buildAuthData(authMaterial);
    const res = await PasswordService.getSensitiveData(passwordId, authData);

    const responseData = res.data;
    const privateKey = await decryptPrivateKey(responseData.userKeys, authMaterial);

    const sensitiveData: SensitiveData = {
      username: null,
      password: "",
    };

    // Decrypt username if it exists
    if (responseData.username !== undefined && responseData.username !== null) {
      const usernameData = responseData.username;
      sensitiveData.username = await encryptionService.decryptDataEncryptedForUser(
        usernameData.encryptedData,
        usernameData.nonce,
        usernameData.encryptionPublicKey,
        privateKey
      );
    }

    // Decrypt password
    const passwordData = responseData.password;
    sensitiveData.password = await encryptionService.decryptDataEncryptedForUser(
      passwordData.encryptedData,
      passwordData.nonce,
      passwordData.encryptionPublicKey,
      privateKey
    );

    return sensitiveData;
  }

  /**
   * Load and decrypt TOTP data using auth material.
   */
  async function loadTotpData(passwordId: string, authMaterial: AuthMaterial): Promise<TotpConfig> {
    const authData = await buildAuthData(authMaterial);
    const res = await PasswordService.getTotpData(passwordId, authData);

    const responseData = res.data;

    if (responseData.totp === null) {
      throw new Error("No TOTP data available for this password");
    }

    const privateKey = await decryptPrivateKey(responseData.userKeys, authMaterial);

    // Decrypt secret key
    const secretKeyData = responseData.totp.secretKey;
    const secretKey = await encryptionService.decryptDataEncryptedForUser(
      secretKeyData.encryptedData,
      secretKeyData.nonce,
      secretKeyData.encryptionPublicKey,
      privateKey
    );

    return {
      secretKey,
      algorithm: responseData.totp.algorithm,
      period: responseData.totp.period,
      digits: responseData.totp.digits,
    };
  }

  /**
   * Copy text to clipboard
   */
  async function copyToClipboard(text: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      Notify.create({
        type: "positive",
        message: `${label} copied to clipboard`,
        position: NOTIFICATION_POSITION,
        timeout: 2000,
      });
    } catch {
      Notify.create({
        type: "negative",
        message: `Failed to copy ${label.toLowerCase()}`,
        position: NOTIFICATION_POSITION,
      });
    }
  }

  /**
   * Handle dialog password submission
   */
  async function handlePasswordEntered(data: { password: string; shouldCache: boolean }): Promise<void> {
    isLoading.value = true;
    setOperationLoading(true);

    try {
      const authMaterial: AuthMaterial = { method: "password", password: data.password };
      await executeCurrentOperation(authMaterial);

      let allowCaching = true;
      if (pendingOperation.value?.type === "custom") {
        allowCaching = pendingOperation.value.options.allowCaching !== false;
      }

      // Cache as both password and auth material
      if (data.shouldCache && allowCaching) {
        await authStore.cachePassword(data.password, 10);
        await authStore.cacheAuthMaterial(authMaterial, 10);
      }

      isDialogOpen.value = false;
      pendingOperation.value = null;
    } catch (error) {
      console.error("Failed to execute operation:", error);

      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          const errorMessage = error.response?.data.message || "Invalid credentials.";
          Notify.create({
            type: "negative",
            message: errorMessage,
            position: NOTIFICATION_POSITION,
          });
          // Keep dialog open so user can retry with correct password
          return;
        } else {
          handleGenericAxiosError(error);
        }
      }

      // Close dialog and reject the pending operation for non-401 errors
      isDialogOpen.value = false;
      const operation = pendingOperation.value;
      pendingOperation.value = null;
      if (error instanceof Error) {
        operation?.reject(error);
      }
    } finally {
      isLoading.value = false;
      isLoadingSensitiveData.value = false;
      isLoadingTotpData.value = false;
    }
  }

  /**
   * Handle passkey authentication triggered from the dialog fallback button.
   */
  async function handlePasskeyRequested(): Promise<void> {
    passkeyLoading.value = true;
    setOperationLoading(true);

    try {
      const operation = pendingOperation.value;
      const material = await webAuthn.authenticateWithPasskey();
      await executeCurrentOperation(material);

      const operationAllowsCaching = operation?.type !== "custom" || operation.options.allowCaching !== false;
      const passkeyAllowsCaching = material.method === "prf" && material.cacheOnUse;
      if (operationAllowsCaching && passkeyAllowsCaching) {
        await authStore.cacheAuthMaterial(material, 10);
      }

      isDialogOpen.value = false;
      pendingOperation.value = null;
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        // User cancelled the passkey prompt — keep dialog open silently
        return;
      }

      console.error("Passkey authentication failed:", error);
      Notify.create({
        type: "negative",
        message: "Passkey authentication failed. Please try again or use your password.",
        position: NOTIFICATION_POSITION,
      });
      // Keep dialog open so user can fall back to password
    } finally {
      passkeyLoading.value = false;
      isLoading.value = false;
      isLoadingSensitiveData.value = false;
      isLoadingTotpData.value = false;
    }
  }

  /**
   * Access sensitive data for reading/viewing
   */
  async function accessSensitiveData(passwordId: string, options: PasswordAccessOptions = {}): Promise<SensitiveData> {
    return new Promise((resolve, reject) => {
      currentPasswordId.value = passwordId;
      showPasskeyOption.value = false;
      pendingOperation.value = {
        type: "read",
        passwordId,
        options,
        resolve,
        reject,
      };

      void resolveAuth(true);
    });
  }

  /**
   * Copy password to clipboard
   */
  async function copyPasswordToClipboard(passwordId: string, options: CopyOperationOptions = {}): Promise<void> {
    const defaultOptions: CopyOperationOptions = {
      title: "Copy Password",
      subtitle: "Enter your password to copy the password to clipboard",
      ...options,
    };

    return new Promise((resolve, reject) => {
      currentPasswordId.value = passwordId;
      showPasskeyOption.value = false;
      pendingOperation.value = {
        type: "copy-password",
        passwordId,
        options: defaultOptions,
        resolve,
        reject,
      };

      void resolveAuth(true);
    });
  }

  /**
   * Copy username to clipboard
   */
  async function copyUsernameToClipboard(passwordId: string, options: CopyOperationOptions = {}): Promise<void> {
    const defaultOptions: CopyOperationOptions = {
      title: "Copy Username",
      subtitle: "Enter your password to copy the username to clipboard",
      ...options,
    };

    return new Promise((resolve, reject) => {
      currentPasswordId.value = passwordId;
      showPasskeyOption.value = false;
      pendingOperation.value = {
        type: "copy-username",
        passwordId,
        options: defaultOptions,
        resolve,
        reject,
      };

      void resolveAuth(true);
    });
  }

  /**
   * Copy TOTP code to clipboard
   */
  async function copyTotpToClipboard(passwordId: string, options: CopyOperationOptions = {}): Promise<void> {
    const defaultOptions: CopyOperationOptions = {
      title: "Copy TOTP Code",
      subtitle: "Enter your password to copy the TOTP code to clipboard",
      ...options,
    };

    return new Promise((resolve, reject) => {
      currentPasswordId.value = passwordId;
      showPasskeyOption.value = false;
      pendingOperation.value = {
        type: "copy-totp",
        passwordId,
        options: defaultOptions,
        resolve,
        reject,
      };

      void resolveAuth(true);
    });
  }

  /**
   * Access TOTP data for a password
   */
  async function accessTotpData(passwordId: string, options: TotpAccessOptions = {}): Promise<TotpConfig> {
    return new Promise((resolve, reject) => {
      currentPasswordId.value = passwordId;
      showPasskeyOption.value = false;
      pendingOperation.value = {
        type: "totp",
        passwordId,
        options,
        resolve,
        reject,
      };

      void resolveAuth(true);
    });
  }

  /**
   * Execute a custom password-protected operation.
   * The handler receives AuthMaterial and should use buildAuthData() to create request payloads.
   */
  async function executePasswordProtectedOperation(
    operationId: string,
    customHandler: (authMaterial: AuthMaterial) => Promise<void>,
    options: CustomOperationOptions = {}
  ): Promise<void> {
    const { allowCaching = true, ...restOptions } = options;
    return new Promise((resolve, reject) => {
      currentPasswordId.value = operationId;
      showPasskeyOption.value = false;
      pendingOperation.value = {
        type: "custom",
        operationId,
        options: { ...restOptions, allowCaching },
        customHandler,
        resolve,
        reject,
      };

      void resolveAuth(allowCaching);
    });
  }

  /**
   * Cache management
   */
  function hasCachedPassword(): boolean {
    return authStore.hasCachedPassword() || authStore.hasCachedAuthMaterial();
  }

  function clearPasswordCache(): void {
    authStore.clearPasswordCache();
    authStore.clearAuthMaterialCache();
    Notify.create({
      type: "info",
      message: "Password cache cleared",
      position: NOTIFICATION_POSITION,
      timeout: 2000,
    });
  }

  // Computed properties for dialog
  const dialogTitle = computed(() => {
    const operation = pendingOperation.value;
    return operation?.options.title || getDefaultTitle(operation?.type);
  });

  const dialogSubtitle = computed(() => {
    const operation = pendingOperation.value;
    return operation?.options.subtitle || getDefaultSubtitle(operation?.type);
  });

  const dialogAllowCaching = computed(() => {
    const operation = pendingOperation.value;
    if (operation?.type === "custom") {
      return operation?.options.allowCaching !== false;
    }

    return true;
  });

  function getDefaultTitle(type?: OperationType): string {
    switch (type) {
      case "read":
        return "View sensitive data";
      case "copy-password":
        return "Copy password";
      case "copy-username":
        return "Copy username";
      case "totp":
        return "View TOTP code";
      case "copy-totp":
        return "Copy TOTP code";
      case "custom":
        return "Authentication required";
      default:
        return "Authentication required";
    }
  }

  function getDefaultSubtitle(type?: OperationType): string {
    switch (type) {
      case "read":
        return "Enter your password to decrypt and view the sensitive data";
      case "copy-password":
        return "Enter your password to copy the password to clipboard";
      case "copy-username":
        return "Enter your password to copy the username to clipboard";
      case "totp":
        return "Enter your password to view the TOTP code";
      case "copy-totp":
        return "Enter your password to copy the TOTP code to clipboard";
      case "custom":
        return "Enter your password to continue";
      default:
        return "Enter your password to continue";
    }
  }

  return {
    // State
    isDialogOpen,
    isLoading,
    isLoadingSensitiveData,
    isLoadingTotpData,
    currentPasswordId,
    showPasskeyOption,
    passkeyLoading,

    // Main methods
    accessSensitiveData,
    accessTotpData,

    // Quick access methods
    copyPasswordToClipboard,
    copyUsernameToClipboard,
    copyTotpToClipboard,

    // Custom operation method
    executePasswordProtectedOperation,

    // Dialog handling
    handlePasswordEntered,
    handlePasskeyRequested,

    // Cache management
    hasCachedPassword,
    clearPasswordCache,

    // Dialog props
    dialogTitle,
    dialogSubtitle,
    dialogAllowCaching,
  };
}
