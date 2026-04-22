import { JOSEError } from "jose/errors";
import { defineStore } from "pinia";
import AuthService from "src/services/AuthService";
import UserService from "src/services/UserService";
import type { DecodedToken } from "src/types/Auth/DecodedToken";
import type { LoginRequest } from "src/types/Requests/Auth/LoginRequest";
import type { UserWithGroups } from "src/types/User/UserWithGroups";
import { encryptionService } from "src/utils/encryption";
import { verifyJwt } from "src/utils/jwt";
import { useVaultStore } from "stores/vault-store";
import { computed, ref } from "vue";

export type AuthMaterial =
  | { method: "password"; password: string }
  | { method: "prf"; prfDerivedKey: Uint8Array; credentialId: string; cacheOnUse: boolean };

export interface CachedPasswordData {
  encryptedPassword: string;
  nonce: string;
  timestamp: number;
  expirationTime: number;
}

export interface CachedAuthData {
  method: "password" | "prf";
  encryptedValue: string;
  nonce: string;
  credentialId?: string;
  timestamp: number;
  expirationTime: number;
}

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string | null>(null);
  const refreshToken = ref<string | null>(null);
  const userInfo = ref<DecodedToken | null>(null);
  const fullUserInfo = ref<UserWithGroups | null>(null);
  const isGroupManager = ref<boolean | null>(null);
  const groupIds = ref<string[]>([]);

  // Password caching state
  const cachedPasswordData = ref<CachedPasswordData | null>(null);
  const cachedAuthData = ref<CachedAuthData | null>(null);
  const hasPasskeys = ref(false);

  const isAuthenticated = computed(() => token.value !== null || refreshToken.value !== null);
  const username = computed(() => userInfo.value?.username);
  const userId = computed(() => userInfo.value?.user_id);
  const userEmail = computed(() => userInfo.value?.email);
  const isAdmin = computed(() => userInfo.value?.roles.includes("ROLE_ADMIN"));
  const managedGroupIds = computed(() => fullUserInfo.value?.managedGroupIds ?? []);
  const vault = useVaultStore();

  async function loadStorage() {
    token.value = localStorage.getItem("accessToken");
    refreshToken.value = localStorage.getItem("refreshToken");
    const userInfoString = localStorage.getItem("userInfo");
    const isGM = localStorage.getItem("isGroupManager");
    const storedGroupIds = localStorage.getItem("groupIds");

    if (
      token.value === null ||
      refreshToken.value === null ||
      userInfoString === null ||
      isGM === null ||
      storedGroupIds === null
    ) {
      logout("expired");
      return;
    }

    userInfo.value = JSON.parse(userInfoString);
    if (userInfo.value === null) {
      logout("expired");
      return;
    }

    groupIds.value = JSON.parse(storedGroupIds);
    isGroupManager.value = !!isGM;
    await loadFullUserInfo();
  }

  function clearStorage() {
    token.value = null;
    refreshToken.value = null;
    userInfo.value = null;
    fullUserInfo.value = null;
    isGroupManager.value = null;
    groupIds.value = [];

    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userInfo");
    localStorage.removeItem("isGroupManager");
    localStorage.removeItem("groupIds");
  }

  async function login(credentials: LoginRequest) {
    const { data } = await AuthService.login(credentials);
    token.value = data.token;
    refreshToken.value = data.refresh_token;

    await loadFullUserInfo();

    localStorage.setItem("accessToken", token.value);
    localStorage.setItem("refreshToken", refreshToken.value);
    localStorage.setItem("userInfo", JSON.stringify(userInfo.value));
    localStorage.setItem("isGroupManager", isGroupManager.value?.toString() ?? "false");
    localStorage.setItem("groupIds", JSON.stringify(groupIds.value));
  }

  async function refresh() {
    if (refreshToken.value === null) {
      throw new Error("No refresh token available");
    }

    const { data } = await AuthService.refreshToken({ refresh_token: refreshToken.value });
    token.value = data.token;

    await loadFullUserInfo();

    localStorage.setItem("accessToken", token.value);
    localStorage.setItem("userInfo", JSON.stringify(userInfo.value));
    localStorage.setItem("isGroupManager", isGroupManager.value?.toString() ?? "false");
    localStorage.setItem("groupIds", JSON.stringify(groupIds.value));
  }

  async function loadFullUserInfo() {
    try {
      userInfo.value = await verifyJwt(token.value);
    } catch (err) {
      if (err instanceof JOSEError && err.code === "ERR_JWT_EXPIRED") {
        try {
          await refresh();
          return;
        } catch {
          logout("expired");
          return;
        }
      } else {
        logout("expired");
        return;
      }
    }

    try {
      const res = await UserService.getUser(userInfo.value.user_id);
      fullUserInfo.value = res.data;
      groupIds.value = res.data.groups.map((group) => group.id) ?? [];
      hasPasskeys.value = res.data.hasPasskeys;
    } catch {
      logout("expired");
    }

    isGroupManager.value = managedGroupIds.value.length > 0;
    await vault.loadVaults(userInfo.value.user_id);
  }

  async function loginWithTokens(tokenData: { token: string; refresh_token: string }) {
    token.value = tokenData.token;
    refreshToken.value = tokenData.refresh_token;

    await loadFullUserInfo();

    localStorage.setItem("accessToken", token.value);
    localStorage.setItem("refreshToken", refreshToken.value);
    localStorage.setItem("userInfo", JSON.stringify(userInfo.value));
    localStorage.setItem("isGroupManager", isGroupManager.value?.toString() ?? "false");
    localStorage.setItem("groupIds", JSON.stringify(groupIds.value));
  }

  function logout(reason?: "expired" | "manual") {
    clearStorage();
    clearPasswordCache();
    clearAuthMaterialCache();
    hasPasskeys.value = false;
    vault.resetVaults();

    // Reset encryption service
    encryptionService.reset();

    window.dispatchEvent(new CustomEvent("auth:logout", { detail: { reason } }));
  }

  // ============================
  // PASSWORD CACHING METHODS
  // ============================

  /**
   * Cache the user's password for the specified duration
   */
  async function cachePassword(password: string, durationMinutes: number): Promise<void> {
    if (durationMinutes === 0) {
      clearPasswordCache();
      return;
    }

    try {
      const encryptedData = await encryptionService.encryptPasswordForCache(password);

      const now = Date.now();
      const expirationTime = now + durationMinutes * 60 * 1000;

      cachedPasswordData.value = {
        encryptedPassword: encryptedData.encryptedPassword,
        nonce: encryptedData.nonce,
        timestamp: now,
        expirationTime: expirationTime,
      };
    } catch (error) {
      console.error("Failed to cache password:", error);
    }
  }

  /**
   * Retrieve the cached password if it exists and is still valid
   */
  async function getCachedPassword(): Promise<string | null> {
    try {
      if (!cachedPasswordData.value) {
        return null;
      }

      const now = Date.now();
      if (now > cachedPasswordData.value.expirationTime) {
        clearPasswordCache();
        return null;
      }

      return await encryptionService.decryptCachedPassword(
        cachedPasswordData.value.encryptedPassword,
        cachedPasswordData.value.nonce
      );
    } catch (error) {
      console.error("Failed to retrieve cached password:", error);
      clearPasswordCache();
      return null;
    }
  }

  /**
   * Check if there's a valid cached password without retrieving it
   */
  function hasCachedPassword(): boolean {
    try {
      if (!cachedPasswordData.value) {
        return false;
      }

      const now = Date.now();
      if (now > cachedPasswordData.value.expirationTime) {
        clearPasswordCache();
        return false;
      }

      return true;
    } catch {
      clearPasswordCache();
      return false;
    }
  }

  /**
   * Clear the cached password
   */
  function clearPasswordCache(): void {
    cachedPasswordData.value = null;
  }

  // ============================
  // AUTH MATERIAL CACHING METHODS
  // ============================

  async function cacheAuthMaterial(material: AuthMaterial, durationMinutes: number): Promise<void> {
    if (durationMinutes === 0) {
      clearAuthMaterialCache();
      return;
    }

    try {
      const valueToCache =
        material.method === "password"
          ? material.password
          : encryptionService.uint8ArrayToBase64(material.prfDerivedKey);

      const encryptedData = await encryptionService.encryptPasswordForCache(valueToCache);

      const now = Date.now();
      cachedAuthData.value = {
        method: material.method,
        encryptedValue: encryptedData.encryptedPassword,
        nonce: encryptedData.nonce,
        credentialId: material.method === "prf" ? material.credentialId : undefined,
        timestamp: now,
        expirationTime: now + durationMinutes * 60 * 1000,
      };
    } catch (error) {
      console.error("Failed to cache auth material:", error);
    }
  }

  async function getCachedAuthMaterial(): Promise<AuthMaterial | null> {
    try {
      if (!cachedAuthData.value) {
        return null;
      }

      const now = Date.now();
      if (now > cachedAuthData.value.expirationTime) {
        clearAuthMaterialCache();
        return null;
      }

      const decryptedValue = await encryptionService.decryptCachedPassword(
        cachedAuthData.value.encryptedValue,
        cachedAuthData.value.nonce
      );

      if (cachedAuthData.value.method === "prf") {
        const credentialId = cachedAuthData.value.credentialId;
        if (!credentialId) {
          clearAuthMaterialCache();
          return null;
        }
        return {
          method: "prf",
          prfDerivedKey: encryptionService.base64ToUint8Array(decryptedValue),
          credentialId,
          cacheOnUse: true,
        };
      }

      return { method: "password", password: decryptedValue };
    } catch (error) {
      console.error("Failed to retrieve cached auth material:", error);
      clearAuthMaterialCache();
      return null;
    }
  }

  function hasCachedAuthMaterial(): boolean {
    try {
      if (!cachedAuthData.value) {
        return false;
      }

      const now = Date.now();
      if (now > cachedAuthData.value.expirationTime) {
        clearAuthMaterialCache();
        return false;
      }

      return true;
    } catch {
      clearAuthMaterialCache();
      return false;
    }
  }

  function clearAuthMaterialCache(): void {
    cachedAuthData.value = null;
  }

  return {
    token,
    refreshToken,
    isAuthenticated,
    username,
    userId,
    userEmail,
    isAdmin,
    isGroupManager,
    managedGroupIds,
    groupIds,
    hasPasskeys,
    login,
    loginWithTokens,
    refresh,
    logout,
    loadStorage,

    // Password caching methods
    cachePassword,
    getCachedPassword,
    hasCachedPassword,
    clearPasswordCache,

    // Auth material caching methods
    cacheAuthMaterial,
    getCachedAuthMaterial,
    hasCachedAuthMaterial,
    clearAuthMaterialCache,
  };
});
