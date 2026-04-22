import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type PatchGroupRequest = {
  users?: string[];
  managers?: string[];
  authData: AuthenticationData;
};
