import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { SerializedRegistrationCredential } from "src/types/WebAuthn/WebAuthnJson";

export type CompleteRegistrationRequest = {
  credential: SerializedRegistrationCredential;
  name: string;
  cacheOnUse: boolean;
  prfSalt: string;
  prfEncryptedPrivateKey: string;
  prfPrivateKeyNonce: string;
  encryptedPassword: ClientEncryptedData;
};
