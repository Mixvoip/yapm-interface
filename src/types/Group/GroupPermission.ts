import type { FolderGroupPermission } from "src/types/Folder/FolderGroupPermission";
import type { PasswordGroupPermission } from "src/types/Password/PasswordGroupPermission";

export type GroupPermission = PasswordGroupPermission | FolderGroupPermission;
