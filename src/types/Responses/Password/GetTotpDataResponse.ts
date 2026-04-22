import type { UserEncryptedData } from "src/types/Encryption/UserEncryptedData";
import type { TotpAlgorithm } from "src/types/Totp/TotpAlgorithm";
import type { TotpDigits } from "src/types/Totp/TotpDigits";
import type { TotpPeriod } from "src/types/Totp/TotpPeriod";
import type { UserKeys } from "src/types/WebAuthn/UserKeys";

export type GetTotpDataResponse = {
  totp: {
    secretKey: UserEncryptedData;
    algorithm: TotpAlgorithm;
    period: TotpPeriod;
    digits: TotpDigits;
  } | null;
  userKeys: UserKeys;
};
