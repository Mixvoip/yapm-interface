import type { FolderField } from "src/enums/FolderField";
import type { PasswordField } from "src/enums/PasswordField";
import type { RequestCreateVaultGroupPermission } from "src/types/Requests/Vault/RequestCreateVaultGroupPermission";

export type CreateVaultRequest = {
  name: string;
  groups: RequestCreateVaultGroupPermission[];
  mandatoryFolderFields?: FolderField[];
  mandatoryPasswordFields?: PasswordField[];
  iconName?: string;
  allowPasswordsAtRoot?: boolean;
};
