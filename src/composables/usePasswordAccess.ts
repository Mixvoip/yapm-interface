import { AxiosError } from "axios";
import { Notify } from "quasar";
import { handleGenericAxiosError } from "src/functions/handle-generic-axios-error";
import PasswordService from "src/services/PasswordService";
import type { TotpConfig } from "src/types/Totp/TotpConfig";
import { encryptionService } from "src/utils/encryption";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import { generateTotpCode } from "src/utils/totp";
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
  customHandler: (userPassword: string) => Promise<void>;
  resolve: (value: void) => void;
  reject: (error: Error) => void;
}

type PendingOperation = PendingReadOperation | PendingCopyOperation | PendingTotpOperation | PendingCustomOperation;

export function usePasswordAccess() {
  const authStore = useAuthStore();

  const isDialogOpen = ref(false);
  const isLoading = ref(false);
  const isLoadingSensitiveData = ref(false);
  const isLoadingTotpData = ref(false);
  const currentPasswordId = ref("");
  const pendingOperation = ref<PendingOperation | null>(null);

  /**
   * Try to execute operation using cached password
   */
  async function tryWithCachedPassword(): Promise<boolean> {
    try {
      const cachedPassword = await authStore.getCachedPassword();
      if (cachedPassword === null) {
        return false;
      }

      setOperationLoading(true);

      await executeCurrentOperation(cachedPassword);
      return true;
    } catch (error) {
      console.error("Failed to execute with cached password:", error);

      // Clear invalid cache
      if (error instanceof AxiosError && error.response?.status === 401) {
        authStore.clearPasswordCache();
      }
      throw error;
    } finally {
      setOperationLoading(false);
    }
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
   * Execute the current pending operation
   */
  async function executeCurrentOperation(userPassword: string): Promise<void> {
    if (pendingOperation.value === null) {
      throw new Error("No pending operation");
    }

    const operation = pendingOperation.value;

    switch (operation.type) {
      case "read": {
        const sensitiveData = await loadSensitiveDataWithPassword(operation.passwordId, userPassword);
        operation.options.onSuccess?.(sensitiveData);
        operation.resolve(sensitiveData);
        break;
      }

      case "copy-password": {
        const passwordData = await loadSensitiveDataWithPassword(operation.passwordId, userPassword);
        await copyToClipboard(passwordData.password, "Password");
        operation.options.onSuccess?.();
        operation.resolve();
        break;
      }

      case "copy-username": {
        const usernameData = await loadSensitiveDataWithPassword(operation.passwordId, userPassword);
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
        const totpData = await loadTotpDataWithPassword(operation.passwordId, userPassword);
        operation.options.onSuccess?.(totpData);
        operation.resolve(totpData);
        break;
      }

      case "copy-totp": {
        const totpConfig = await loadTotpDataWithPassword(operation.passwordId, userPassword);
        const code = generateTotpCode(totpConfig);
        await copyToClipboard(code, "TOTP code");
        operation.options.onSuccess?.();
        operation.resolve();
        break;
      }

      case "custom": {
        await operation.customHandler(userPassword);
        operation.options.onSuccess?.();
        operation.resolve();
        break;
      }
    }
  }

  /**
   * Load sensitive data with password
   */
  async function loadSensitiveDataWithPassword(passwordId: string, userPassword: string): Promise<SensitiveData> {
    const encryptedPassword = await encryptionService.encryptForServer(userPassword);
    const res = await PasswordService.getSensitiveData(passwordId, encryptedPassword);

    const responseData = res.data;
    const userKeys = responseData.userKeys;
    const privateKey = await encryptionService.decryptUserPrivateKey(
      userPassword,
      userKeys.privateKey,
      userKeys.nonce,
      userKeys.salt
    );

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
   * Load TOTP data with password
   */
  async function loadTotpDataWithPassword(passwordId: string, userPassword: string): Promise<TotpConfig> {
    const encryptedPassword = await encryptionService.encryptForServer(userPassword);
    const res = await PasswordService.getTotpData(passwordId, encryptedPassword);

    const responseData = res.data;

    if (responseData.totp === null) {
      throw new Error("No TOTP data available for this password");
    }

    const userKeys = responseData.userKeys;
    const privateKey = await encryptionService.decryptUserPrivateKey(
      userPassword,
      userKeys.privateKey,
      userKeys.nonce,
      userKeys.salt
    );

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
      await executeCurrentOperation(data.password);

      let allowCaching = true;
      if (pendingOperation.value?.type === "custom") {
        allowCaching = pendingOperation.value.options.allowCaching !== false;
      }

      // Cache the password if requested
      if (data.shouldCache && allowCaching) {
        await authStore.cachePassword(data.password, 10);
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
        } else {
          handleGenericAxiosError(error);
        }
      }
    } finally {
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
      pendingOperation.value = {
        type: "read",
        passwordId,
        options,
        resolve,
        reject,
      };

      // Try cached password first
      tryWithCachedPassword()
        .then((success) => {
          if (!success) {
            isDialogOpen.value = true;
          }
        })
        .catch((error) => {
          console.error("Failed to use cached password:", error);
          isDialogOpen.value = true;
        });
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
      pendingOperation.value = {
        type: "copy-password",
        passwordId,
        options: defaultOptions,
        resolve,
        reject,
      };

      // Try cached password first
      tryWithCachedPassword()
        .then((success) => {
          if (!success) {
            isDialogOpen.value = true;
          }
        })
        .catch((error) => {
          console.error("Failed to use cached password:", error);
          isDialogOpen.value = true;
        });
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
      pendingOperation.value = {
        type: "copy-username",
        passwordId,
        options: defaultOptions,
        resolve,
        reject,
      };

      // Try cached password first
      tryWithCachedPassword()
        .then((success) => {
          if (!success) {
            isDialogOpen.value = true;
          }
        })
        .catch((error) => {
          console.error("Failed to use cached password:", error);
          isDialogOpen.value = true;
        });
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
      pendingOperation.value = {
        type: "copy-totp",
        passwordId,
        options: defaultOptions,
        resolve,
        reject,
      };

      // Try cached password first
      tryWithCachedPassword()
        .then((success) => {
          if (!success) {
            isDialogOpen.value = true;
          }
        })
        .catch((error) => {
          console.error("Failed to use cached password:", error);
          isDialogOpen.value = true;
        });
    });
  }

  /**
   * Access TOTP data for a password
   */
  async function accessTotpData(passwordId: string, options: TotpAccessOptions = {}): Promise<TotpConfig> {
    return new Promise((resolve, reject) => {
      currentPasswordId.value = passwordId;
      pendingOperation.value = {
        type: "totp",
        passwordId,
        options,
        resolve,
        reject,
      };

      // Try cached password first
      tryWithCachedPassword()
        .then((success) => {
          if (!success) {
            isDialogOpen.value = true;
          }
        })
        .catch((error) => {
          console.error("Failed to use cached password:", error);
          isDialogOpen.value = true;
        });
    });
  }

  /**
   * Execute a custom password-protected operation
   */
  async function executePasswordProtectedOperation(
    operationId: string,
    customHandler: (userPassword: string) => Promise<void>,
    options: CustomOperationOptions = {}
  ): Promise<void> {
    const { allowCaching = true, ...restOptions } = options;
    return new Promise((resolve, reject) => {
      currentPasswordId.value = operationId;
      pendingOperation.value = {
        type: "custom",
        operationId,
        options: { ...restOptions, allowCaching },
        customHandler,
        resolve,
        reject,
      };

      if (!allowCaching) {
        isDialogOpen.value = true;
        return;
      }

      // Try cached password first
      tryWithCachedPassword()
        .then((success) => {
          if (!success) {
            isDialogOpen.value = true;
          }
        })
        .catch((error) => {
          console.error("Failed to use cached password:", error);
          isDialogOpen.value = true;
        });
    });
  }

  /**
   * Cache management
   */
  function hasCachedPassword(): boolean {
    return authStore.hasCachedPassword();
  }

  function clearPasswordCache(): void {
    authStore.clearPasswordCache();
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
        return "View Sensitive Data";
      case "copy-password":
        return "Copy Password";
      case "copy-username":
        return "Copy Username";
      case "totp":
        return "View TOTP Code";
      case "copy-totp":
        return "Copy TOTP Code";
      case "custom":
        return "Authentication Required";
      default:
        return "Authentication Required";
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

    // Cache management
    hasCachedPassword,
    clearPasswordCache,

    // Dialog props
    dialogTitle,
    dialogSubtitle,
    dialogAllowCaching,
  };
}
