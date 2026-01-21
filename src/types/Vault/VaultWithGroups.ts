import type { UserShare } from "src/types/User/UserShare";
import type { Vault } from "src/types/Vault/Vault";
import type { VaultGroupPermission } from "src/types/Vault/VaultGroupPermission";

export type VaultWithGroups = Vault & {
  groups: VaultGroupPermission[];
  users: UserShare[];
};
