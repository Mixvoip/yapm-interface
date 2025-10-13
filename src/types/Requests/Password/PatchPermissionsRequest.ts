import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";

export type PatchPasswordPermissionsRequest = {
  encryptedPassword: ClientEncryptedData;
  groups: RequestPasswordGroupPermission[];
};
