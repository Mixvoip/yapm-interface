import type { FolderMinimised } from "src/types/Folder/FolderMinimised";
import type { VaultMinimised } from "src/types/Vault/VaultMinimised";

export type FolderForSearch = FolderMinimised & {
  externalId: string | null;
  vault: VaultMinimised;
  folder: FolderMinimised | null;
};
