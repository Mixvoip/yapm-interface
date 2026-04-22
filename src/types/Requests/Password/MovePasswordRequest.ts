import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type MovePasswordRequest = {
  authData: AuthenticationData;
  vaultId: string;
  folderId?: string | null;
};
