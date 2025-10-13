import type { UserEncryptedData } from "src/types/Encryption/UserEncryptedData";

export type GetSensitiveDataResponse = {
  username?: UserEncryptedData | null;
  password: UserEncryptedData;
  userKeys: {
    privateKey: string;
    nonce: string;
    salt: string;
  };
};
