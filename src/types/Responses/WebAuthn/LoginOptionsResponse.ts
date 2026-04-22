import type { PublicKeyCredentialRequestOptionsJSON } from "src/types/WebAuthn/WebAuthnJson";

export type LoginOptionsResponse = {
  sessionToken: string;
  publicKeyOptions: PublicKeyCredentialRequestOptionsJSON;
  prfSalts: Record<string, string>;
};
