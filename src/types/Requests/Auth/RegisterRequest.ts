import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export type RegisterRequest = {
  encryptedPassword: ClientEncryptedData;
};
