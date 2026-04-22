import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";
import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type PatchFolderPermissionsRequest = {
  authData: AuthenticationData;
  groups: RequestFolderGroupPermission[];
  userPermissions?: UserPermissionWithPartialDto[];
  cascade?: boolean;
};
