import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type ChangePasswordRequest = {
  authData: AuthenticationData;
  newEncryptedPassword: ClientEncryptedData;
};
