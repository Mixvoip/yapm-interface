import type { Folder } from "src/types/Folder/Folder";
import type { FolderGroupPermission } from "src/types/Folder/FolderGroupPermission";
import type { UserShare } from "src/types/User/UserShare";

export type FolderWithGroups = Folder & {
  groups: FolderGroupPermission[];
  users?: UserShare[];
};
