import type { UserMinimised } from "src/types/User/UserMinimised";

export type CreateTimeBasedShareResponse = {
  id: string;
  passwordTitle: string;
  sharedWith: UserMinimised;
  expiresAt: string;
  createdAt: string;
};
