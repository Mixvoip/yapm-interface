type PasswordUserKeys = {
  authMethod: "password";
  privateKey: string;
  nonce: string;
  salt: string;
};

type PrfUserKeys = {
  authMethod: "prf";
  privateKey: string;
  nonce: string;
  credentialId: string;
  prfSalt: string;
};

export type UserKeys = PasswordUserKeys | PrfUserKeys;
