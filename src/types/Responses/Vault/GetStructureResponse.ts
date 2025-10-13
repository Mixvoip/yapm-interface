import type { FolderStructure } from "src/types/Folder/FolderStructure";
import type { PasswordMinimised } from "src/types/Password/PasswordMinimised";

export type GetStructureResponse = {
  folders: FolderStructure[];
  passwords: PasswordMinimised[];
};
