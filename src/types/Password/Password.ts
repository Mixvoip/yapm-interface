import type { EditorFields } from "src/types/EditorFields";
import type { PasswordMinimised } from "src/types/Password/PasswordMinimised";
import type { TotpPeriod } from "src/types/Totp/TotpPeriod";

export type Password = PasswordMinimised &
  EditorFields & {
    target?: string | null;
    description?: string | null;
    location?: string | null;
    externalId?: string | null;
    hasTotp?: boolean;
    totpPeriod?: TotpPeriod | null;
  };
