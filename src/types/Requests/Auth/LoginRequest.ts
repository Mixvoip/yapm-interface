import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export type LoginRequest = {
  encryptedCredentials: ClientEncryptedData;
};
