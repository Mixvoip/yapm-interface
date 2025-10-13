import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";

export type CreatePasswordRequest = {
  title: string;
  encryptedPassword: ClientEncryptedData;
  encryptedUsername?: ClientEncryptedData | null;
  target?: string | null;
  description?: string | null;
  location?: string | null;
  externalId?: string | null;
  vaultId: string;
  folderId?: string;
  groups: RequestPasswordGroupPermission[];
};
