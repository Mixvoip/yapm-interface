import type { FolderMinimised } from "src/types/Folder/FolderMinimised";

export type FolderWithParent = FolderMinimised & {
  parentFolder: FolderWithParent | null;
};
