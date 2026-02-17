import type { TotpAlgorithm } from "./TotpAlgorithm";
import type { TotpDigits } from "./TotpDigits";
import type { TotpPeriod } from "./TotpPeriod";

export type TotpConfig = {
  secretKey: string;
  algorithm: TotpAlgorithm;
  period: TotpPeriod;
  digits: TotpDigits;
};
