import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { TotpDataDto } from "src/types/Requests/Password/TotpDataDto";

export type PatchSensitiveDataRequest = {
  encryptedUserPassword: ClientEncryptedData;
  encryptedPassword?: ClientEncryptedData;
  encryptedUsername?: ClientEncryptedData | null;
  totp?: TotpDataDto | null;
};
