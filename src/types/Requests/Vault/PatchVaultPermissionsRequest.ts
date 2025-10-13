import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestVaultGroupPermission } from "src/types/Requests/Vault/RequestVaultGroupPermission";

export type PatchVaultPermissionsRequest = {
  encryptedPassword: ClientEncryptedData;
  groups: RequestVaultGroupPermission[];
  cascade?: boolean;
};
