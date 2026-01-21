import type { UserShare } from "src/types/User/UserShare";

type UserShareWithPartial = UserShare & { partial: boolean };

export function hasUserSharePartial(user: UserShare): user is UserShareWithPartial {
  return "partial" in user;
}
