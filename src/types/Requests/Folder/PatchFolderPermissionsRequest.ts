import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";

export type PatchFolderPermissionsRequest = {
  encryptedPassword: ClientEncryptedData;
  groups: RequestFolderGroupPermission[];
  cascade?: boolean;
};
