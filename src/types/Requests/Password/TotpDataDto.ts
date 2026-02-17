import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { TotpAlgorithm } from "src/types/Totp/TotpAlgorithm";
import type { TotpDigits } from "src/types/Totp/TotpDigits";
import type { TotpPeriod } from "src/types/Totp/TotpPeriod";

export type TotpDataDto = {
  encryptedSecretKey: ClientEncryptedData;
  algorithm: TotpAlgorithm;
  period: TotpPeriod;
  digits: TotpDigits;
};
