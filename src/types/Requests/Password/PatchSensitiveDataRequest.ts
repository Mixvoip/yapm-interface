import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export type PatchSensitiveDataRequest = {
  encryptedUserPassword: ClientEncryptedData;
  encryptedPassword?: ClientEncryptedData;
  encryptedUsername?: ClientEncryptedData | null;
};
