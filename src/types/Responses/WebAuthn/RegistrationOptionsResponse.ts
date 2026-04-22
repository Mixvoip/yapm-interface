import type { PublicKeyCredentialCreationOptionsJSON } from "src/types/WebAuthn/WebAuthnJson";

export type RegistrationOptionsResponse = {
  publicKeyOptions: PublicKeyCredentialCreationOptionsJSON;
  prfSalt: string;
  userKeys: {
    privateKey: string;
    nonce: string;
    salt: string;
  };
};
