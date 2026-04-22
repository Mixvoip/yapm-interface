import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type CreateTimeBasedShareRequest = {
  passwordId: string;
  recipientId: string;
  duration: "1h" | "2h" | "24h";
  authData: AuthenticationData;
};
