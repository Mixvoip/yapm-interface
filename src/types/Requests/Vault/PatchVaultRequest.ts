import type { FolderField } from "src/enums/FolderField";
import type { PasswordField } from "src/enums/PasswordField";

export type PatchVaultRequest = {
  name?: string;
  mandatoryFolderFields?: FolderField[] | null;
  mandatoryPasswordFields?: PasswordField[] | null;
  iconName?: string;
  allowPasswordsAtRoot?: boolean;
  description?: string | null;
};
