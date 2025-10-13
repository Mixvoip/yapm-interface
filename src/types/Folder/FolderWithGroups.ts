import type { Folder } from "src/types/Folder/Folder";
import type { FolderGroupPermission } from "src/types/Folder/FolderGroupPermission";

export type FolderWithGroups = Folder & {
  groups: FolderGroupPermission[];
};
