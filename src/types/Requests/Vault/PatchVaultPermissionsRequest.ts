import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";
import type { RequestVaultGroupPermission } from "src/types/Requests/Vault/RequestVaultGroupPermission";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type PatchVaultPermissionsRequest = {
  authData: AuthenticationData;
  groups: RequestVaultGroupPermission[];
  userPermissions?: UserPermissionWithPartialDto[];
  cascade?: boolean;
};
