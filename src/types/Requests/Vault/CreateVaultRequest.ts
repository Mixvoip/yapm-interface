import type { FolderField } from "src/enums/FolderField";
import type { PasswordField } from "src/enums/PasswordField";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import type { RequestCreateVaultGroupPermission } from "src/types/Requests/Vault/RequestCreateVaultGroupPermission";

export type CreateVaultRequest = {
  name: string;
  groups?: RequestCreateVaultGroupPermission[];
  mandatoryFolderFields?: FolderField[];
  mandatoryPasswordFields?: PasswordField[];
  iconName?: string;
  description?: string | null;
  allowPasswordsAtRoot?: boolean;
  userPermissions?: UserPermissionDto[];
};
