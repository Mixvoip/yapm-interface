import type { RequestCreateFolderGroupPermission } from "src/types/Requests/Folder/RequestCreateFolderGroupPermission";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";

export type CreateFolderRequest = {
  name: string;
  vaultId: string;
  parentFolderId?: string | null;
  externalId?: string | null;
  iconName?: string;
  description?: string | null;
  groups: RequestCreateFolderGroupPermission[];
  userPermissions?: UserPermissionDto[];
};
