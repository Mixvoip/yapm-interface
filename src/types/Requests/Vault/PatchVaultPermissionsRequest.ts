import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";
import type { RequestVaultGroupPermission } from "src/types/Requests/Vault/RequestVaultGroupPermission";

export type PatchVaultPermissionsRequest = {
  encryptedPassword: ClientEncryptedData;
  groups: RequestVaultGroupPermission[];
  userPermissions?: UserPermissionWithPartialDto[];
  cascade?: boolean;
};
