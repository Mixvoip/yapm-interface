import * as OTPAuth from "otpauth";
import { TotpAlgorithm } from "src/types/Totp/TotpAlgorithm";
import type { TotpConfig } from "src/types/Totp/TotpConfig";
import { TotpDigits } from "src/types/Totp/TotpDigits";
import { TotpPeriod } from "src/types/Totp/TotpPeriod";

/**
 * Generate a TOTP code from the given configuration
 */
export function generateTotpCode(config: TotpConfig): string {
  try {
    const totp = new OTPAuth.TOTP({
      secret: OTPAuth.Secret.fromBase32(config.secretKey),
      algorithm: config.algorithm.toUpperCase(),
      digits: config.digits,
      period: config.period,
    });

    return totp.generate();
  } catch (error) {
    console.error("Failed to generate TOTP code:", error);
    return "------";
  }
}

/**
 * Calculate the remaining seconds until the current TOTP code expires
 */
export function getRemainingSeconds(period: number): number {
  const now = Math.floor(Date.now() / 1000);
  return period - (now % period);
}

/**
 * Algorithm options for select inputs
 */
export const TOTP_ALGORITHM_OPTIONS = [
  { label: "SHA-1", value: TotpAlgorithm.Sha1 },
  { label: "SHA-256", value: TotpAlgorithm.Sha256 },
  { label: "SHA-512", value: TotpAlgorithm.Sha512 },
];

/**
 * Period options for select inputs
 */
export const TOTP_PERIOD_OPTIONS = [
  { label: "30 seconds", value: TotpPeriod.Thirty },
  { label: "60 seconds", value: TotpPeriod.Sixty },
];

/**
 * Digits options for select inputs
 */
export const TOTP_DIGITS_OPTIONS = [
  { label: "6 digits", value: TotpDigits.Six },
  { label: "8 digits", value: TotpDigits.Eight },
];
