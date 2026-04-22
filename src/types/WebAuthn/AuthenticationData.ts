import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { PrfClientData } from "src/types/WebAuthn/PrfClientData";

export type AuthenticationData = {
  encryptedPassword?: ClientEncryptedData | null;
  prfData?: PrfClientData | null;
};
