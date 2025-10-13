import type { PasswordGroupPermission } from "src/types/Password/PasswordGroupPermission";

export type FolderGroupPermission = PasswordGroupPermission & {
  partial: boolean;
};
