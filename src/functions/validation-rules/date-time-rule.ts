import type { ValidationRule } from "quasar";

export const dateTimeRule: ValidationRule<string | null> = (value) => {
  if (value === null) {
    return true;
  }

  const date = new Date(value);
  /**
   *  ensure that we search for at least 7 characters
   *  for example value=2 will be a valid date but not for the symfony validation
   *  so we force to search for at least YYYY-mm
   */
  if (date.toString() !== "Invalid Date" && value.length > 7) {
    return true;
  }

  return "This field must be a valid date.";
};
