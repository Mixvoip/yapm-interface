import type { EditorFields } from "src/types/EditorFields";
import type {
  VaultMinimisedWithGroupsAndMandatoryFields
} from "src/types/Vault/VaultMinimisedWithGroupsAndMandatoryFields";

export type VaultWithGroupsAndMandatoryFields = EditorFields & VaultMinimisedWithGroupsAndMandatoryFields;
