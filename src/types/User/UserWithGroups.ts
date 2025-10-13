import type { GroupMinimised } from "src/types/Group/GroupMinimised";
import type { User } from "src/types/User/User";

export type UserWithGroups = User & {
  groups: GroupMinimised[];
};
