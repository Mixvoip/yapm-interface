import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";

export type RequestFolderGroupPermissionsWithName = RequestFolderGroupPermission & { name: string };
