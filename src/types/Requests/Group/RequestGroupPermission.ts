import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";

export type RequestGroupPermission = RequestPasswordGroupPermission | RequestFolderGroupPermission;
