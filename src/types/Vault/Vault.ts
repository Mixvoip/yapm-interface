import type { EditorFields } from "src/types/EditorFields";
import type { VaultMinimised } from "src/types/Vault/VaultMinimised";

export type Vault = VaultMinimised &
  EditorFields & {
    description: string | null;
  };
