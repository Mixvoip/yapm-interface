import type { PublicKeyCredentialRequestOptionsJSON } from "src/types/WebAuthn/WebAuthnJson";

export type DiscoverableLoginOptionsResponse = {
  sessionToken: string;
  publicKeyOptions: PublicKeyCredentialRequestOptionsJSON;
};
