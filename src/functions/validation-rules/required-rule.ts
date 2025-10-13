import type { ValidationRule } from "quasar";

export const requiredRule: ValidationRule<string | null> = (value) => {
  if (value !== null && value.length > 0) {
    return true;
  }

  return "This field is required.";
};
