import type { ValidationRule } from "quasar";

export const max180CharsRule: ValidationRule<string | null> = (value) => {
  if (value === null || value.length <= 180) {
    return true;
  }

  return "This field must be less than 180 characters.";
};
