import type { FolderField } from "src/enums/FolderField";
import type { PasswordField } from "src/enums/PasswordField";
import type { VaultMinimisedWithGroups } from "src/types/Vault/VaultMinimisedWithGroups";

export type VaultMinimisedWithGroupsAndMandatoryFields = VaultMinimisedWithGroups & {
  mandatoryFolderFields: FolderField[] | null;
  mandatoryPasswordFields: PasswordField[] | null;
};
