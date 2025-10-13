import type { FolderMinimised } from "src/types/Folder/FolderMinimised";
import type { PasswordWithGroups } from "src/types/Password/PasswordWithGroups";

export type PasswordWithGroupsAndFolder = PasswordWithGroups & {
  folder: FolderMinimised;
};
