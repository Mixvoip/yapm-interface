import type { FolderField } from "src/enums/FolderField";
import type { PasswordField } from "src/enums/PasswordField";
import type { VaultWithGroups } from "src/types/Vault/VaultWithGroups";

export type VaultWithGroupsAndMandatoryFields = VaultWithGroups & {
  mandatoryFolderFields: FolderField[] | null;
  mandatoryPasswordFields: PasswordField[] | null;
};
