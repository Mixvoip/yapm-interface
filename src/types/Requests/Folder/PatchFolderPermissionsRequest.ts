import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";
import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";

export type PatchFolderPermissionsRequest = {
  encryptedPassword: ClientEncryptedData;
  groups: RequestFolderGroupPermission[];
  userPermissions?: UserPermissionWithPartialDto[];
  cascade?: boolean;
};
