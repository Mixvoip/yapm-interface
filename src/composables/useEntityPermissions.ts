import { Notify } from "quasar";
import { buildAuthData, usePasswordAccess } from "src/composables/usePasswordAccess";
import FolderService from "src/services/FolderService";
import PasswordService from "src/services/PasswordService";
import VaultService from "src/services/VaultService";
import type { PatchFolderPermissionsRequest } from "src/types/Requests/Folder/PatchFolderPermissionsRequest";
import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";
import { isFolderArray, isVaultArray } from "src/types/Requests/Group/guards";
import type { RequestGroupPermission } from "src/types/Requests/Group/RequestGroupPermission";
import type { PatchPasswordPermissionsRequest } from "src/types/Requests/Password/PatchPermissionsRequest";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";
import type { RequestUserPermission } from "src/types/Requests/User/RequestUserPermission";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";
import type { PatchVaultPermissionsRequest } from "src/types/Requests/Vault/PatchVaultPermissionsRequest";
import type { RequestVaultGroupPermission } from "src/types/Requests/Vault/RequestVaultGroupPermission";
import type { PatchFolderPermissionsResponse } from "src/types/Responses/Folder/PatchFolderPermissionsResponse";
import type { PatchVaultPermissionsResponse } from "src/types/Responses/Vault/PatchVaultPermissionsResponse";
import { NOTIFICATION_POSITION } from "src/utils/notification-defaults";
import type { AuthMaterial } from "stores/auth-store";
import { useRouter } from "vue-router";

export type EntityType = "password" | "folder" | "vault";

interface EntityPermissionOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useEntityPermissions() {
  const passwordAccess = usePasswordAccess();
  const $router = useRouter();

  /**
   * Execute password permissions update
   */
  async function executePasswordPermissions(
    passwordId: string,
    groups: RequestPasswordGroupPermission[],
    userPermissions: UserPermissionDto[],
    authMaterial: AuthMaterial
  ): Promise<void> {
    const authData = await buildAuthData(authMaterial);

    const payload: PatchPasswordPermissionsRequest = {
      authData,
      groups,
      userPermissions: userPermissions.length > 0 ? userPermissions : undefined,
    };

    await PasswordService.patchPermissions(passwordId, payload);
  }

  /**
   * Execute folder permissions update
   */
  async function executeFolderPermissions(
    folderId: string,
    groups: RequestFolderGroupPermission[],
    userPermissions: UserPermissionWithPartialDto[],
    cascade: boolean,
    authMaterial: AuthMaterial
  ): Promise<PatchFolderPermissionsResponse> {
    const authData = await buildAuthData(authMaterial);

    const payload: PatchFolderPermissionsRequest = {
      authData,
      groups,
      userPermissions: userPermissions.length > 0 ? userPermissions : undefined,
      cascade,
    };

    const response = await FolderService.patchPermissions(folderId, payload);
    return response.data;
  }

  /**
   * Execute vault permissions update
   */
  async function executeVaultPermissions(
    vaultId: string,
    groups: RequestVaultGroupPermission[],
    userPermissions: UserPermissionWithPartialDto[],
    cascade: boolean,
    authMaterial: AuthMaterial
  ): Promise<PatchVaultPermissionsResponse> {
    const authData = await buildAuthData(authMaterial);

    const payload: PatchVaultPermissionsRequest = {
      authData,
      groups,
      userPermissions: userPermissions.length > 0 ? userPermissions : undefined,
      cascade,
    };

    const response = await VaultService.patchPermissions(vaultId, payload);
    return response.data;
  }

  /**
   * Convert RequestUserPermission to UserPermissionDto
   */
  function toUserPermissionDto(users: RequestUserPermission[]): UserPermissionDto[] {
    return users.map((u) => ({
      userId: u.userId,
      canWrite: u.canWrite,
    }));
  }

  /**
   * Convert RequestUserPermission to UserPermissionWithPartialDto
   */
  function toUserPermissionWithPartialDto(users: RequestUserPermission[]): UserPermissionWithPartialDto[] {
    return users.map((u) => ({
      userId: u.userId,
      canWrite: u.canWrite,
      partial: "partial" in u ? u.partial : false,
    }));
  }

  /**
   * Update permissions for any entity type
   */
  async function updateEntityPermissions(
    entityType: EntityType,
    entityId: string,
    entityTitle: string,
    groups: RequestGroupPermission[],
    users: RequestUserPermission[],
    cascade?: boolean,
    options: EntityPermissionOptions = {}
  ): Promise<void> {
    const entityLabel = entityType.charAt(0).toUpperCase() + entityType.slice(1);

    const operationHandler = async (authMaterial: AuthMaterial) => {
      let response: PatchFolderPermissionsResponse | null = null;

      switch (entityType) {
        case "password":
          await executePasswordPermissions(entityId, groups, toUserPermissionDto(users), authMaterial);
          break;
        case "folder":
          if (groups.length > 0 && !isFolderArray(groups)) {
            throw new Error(`Cannot update permissions for ${entityLabel} without partial permissions`);
          }
          response = await executeFolderPermissions(
            entityId,
            groups as RequestFolderGroupPermission[],
            toUserPermissionWithPartialDto(users),
            cascade ?? false,
            authMaterial
          );
          break;
        case "vault":
          if (groups.length > 0 && !isVaultArray(groups)) {
            throw new Error(`Cannot update permissions for ${entityLabel} without partial permissions`);
          }
          response = await executeVaultPermissions(
            entityId,
            groups as RequestVaultGroupPermission[],
            toUserPermissionWithPartialDto(users),
            cascade ?? false,
            authMaterial
          );
          break;
        default:
          throw new Error(`Unsupported entity type`);
      }

      // Show appropriate success message
      if (response !== null) {
        Notify.create({
          type: "info",
          message: `${entityLabel} permission update started`,
          caption: "The operation is running in the background. Changes will be applied shortly.",
          position: NOTIFICATION_POSITION,
          timeout: 5000,
          actions: [
            {
              label: "View share",
              color: "white",
              noCaps: true,
              handler: () => {
                void $router.push(`/my-shares?search=${response?.id ?? ""}`);
              },
            },
          ],
        });
      } else {
        Notify.create({
          type: "positive",
          message: `${entityLabel} permissions updated`,
          position: NOTIFICATION_POSITION,
          timeout: 3000,
        });
      }
    };

    const cascadeText = cascade ? " and cascade permissions" : "";

    await passwordAccess.executePasswordProtectedOperation(entityId, operationHandler, {
      title: `Update ${entityLabel} Permissions`,
      subtitle: `Enter your password to re-encrypt${cascadeText} for ${entityTitle}`,
      allowCaching: false,
      onSuccess: () => {
        options.onSuccess?.();
      },
      onError: (error) => {
        console.error(`Failed to update ${entityType} permissions:`, error);
        options.onError?.(error);
      },
    });
  }

  return {
    updateEntityPermissions,
    passwordAccess,
  };
}
