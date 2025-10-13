import type { FolderMinimised } from "src/types/Folder/FolderMinimised";
import type { PasswordMinimised } from "src/types/Password/PasswordMinimised";
import type { VaultMinimised } from "src/types/Vault/VaultMinimised";

export type PasswordForSearch = PasswordMinimised & {
  target?: string | null;
  externalId?: string | null;
  vault: VaultMinimised;
  folder?: FolderMinimised | null;
};
