import type { PublicKeyCredentialRequestOptionsJSON } from "src/types/WebAuthn/WebAuthnJson";

export type AuthenticationOptionsResponse = {
  publicKeyOptions: PublicKeyCredentialRequestOptionsJSON;
  prfSalts: Record<string, string>;
  credentialSettings: Record<string, { cacheOnUse: boolean }>;
};
