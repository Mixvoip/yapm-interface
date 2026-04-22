import type { UserMinimised } from "src/types/User/UserMinimised";

export type TimeBasedShare = {
  id: string;
  passwordTitle: string;
  sharedBy: UserMinimised;
  sharedWith: UserMinimised;
  expiresAt: string;
  accessedAt: string | null;
  createdAt: string;
};
