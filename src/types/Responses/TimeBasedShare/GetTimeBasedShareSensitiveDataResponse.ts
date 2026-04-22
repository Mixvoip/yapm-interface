import type { UserEncryptedData } from "src/types/Encryption/UserEncryptedData";
import type { UserKeys } from "src/types/WebAuthn/UserKeys";

export type GetTimeBasedShareSensitiveDataResponse = {
  username: UserEncryptedData | null;
  password: UserEncryptedData;
  userKeys: UserKeys;
};
