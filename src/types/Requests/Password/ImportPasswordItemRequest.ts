import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";

export type ImportPasswordItemRequest = {
  title: string;
  encryptedPassword: ClientEncryptedData;
  encryptedUsername?: ClientEncryptedData | null;
  target?: string | null;
  externalId?: string | null;
  location?: string | null;
  vaultId: string;
  folderId?: string | null;
};
