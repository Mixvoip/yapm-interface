import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";

export type PatchPasswordPermissionsRequest = {
  encryptedPassword: ClientEncryptedData;
  groups: RequestPasswordGroupPermission[];
  userPermissions?: UserPermissionDto[];
};
