import type { ValidationRule } from "quasar";

export const max128CharsRule: ValidationRule<string | null> = (value) => {
  if (value === null || value.length <= 128) {
    return true;
  }

  return "This field must be less than 128 characters.";
};
