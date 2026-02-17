import type { ValidationRule } from "quasar";

const BASE32_REGEX = /^[A-Z2-7]+=*$/i;

export const base32Rule: ValidationRule<string | null> = (value) => {
  if (value === null || value.trim() === "") {
    return true;
  }

  const normalized = value.replace(/\s/g, "");
  return BASE32_REGEX.test(normalized) || "Invalid Base32 format";
};
