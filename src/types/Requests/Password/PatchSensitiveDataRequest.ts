import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { TotpDataDto } from "src/types/Requests/Password/TotpDataDto";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type PatchSensitiveDataRequest = {
  authData: AuthenticationData;
  encryptedPassword?: ClientEncryptedData;
  encryptedUsername?: ClientEncryptedData | null;
  totp?: TotpDataDto | null;
};
