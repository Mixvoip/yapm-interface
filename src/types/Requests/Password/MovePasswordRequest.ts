import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export type MovePasswordRequest = {
  encryptedUserPassword: ClientEncryptedData;
  vaultId: string;
  folderId?: string | null;
};
