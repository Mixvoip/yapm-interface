import type { FolderStructure } from "src/types/Folder/FolderStructure";
import type { PasswordMinimised } from "src/types/Password/PasswordMinimised";

export type GetStructureResponse = {
  folder: FolderStructure;
  folders: FolderStructure[];
  passwords: PasswordMinimised[];
};
