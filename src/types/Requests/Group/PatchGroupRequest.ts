import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export type PatchGroupRequest = {
  users?: string[];
  managers?: string[];
  encryptedPassword: ClientEncryptedData;
};
