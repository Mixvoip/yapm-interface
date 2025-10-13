import type { RequestCreateFolderGroupPermission } from "src/types/Requests/Folder/RequestCreateFolderGroupPermission";

export type CreateFolderRequest = {
  name: string;
  vaultId: string;
  parentFolderId?: string | null;
  externalId?: string | null;
  groups: RequestCreateFolderGroupPermission[];
};
