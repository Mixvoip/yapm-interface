import type { EditorFields } from "src/types/EditorFields";
import type { PasswordMinimised } from "src/types/Password/PasswordMinimised";

export type Password = PasswordMinimised &
  EditorFields & {
    target?: string | null;
    description?: string | null;
    location?: string | null;
    externalId?: string | null;
  };
