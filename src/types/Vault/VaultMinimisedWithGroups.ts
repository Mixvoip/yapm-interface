import type { UserShare } from "src/types/User/UserShare";
import type { VaultGroupPermission } from "src/types/Vault/VaultGroupPermission";
import type { VaultMinimised } from "src/types/Vault/VaultMinimised";

export type VaultMinimisedWithGroups = VaultMinimised & {
  groups: VaultGroupPermission[];
  users: UserShare[];
};
