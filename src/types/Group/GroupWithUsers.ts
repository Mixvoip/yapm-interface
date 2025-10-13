import type { Group } from "src/types/Group/Group";
import type { UserMinimised } from "src/types/User/UserMinimised";

export type GroupWithUsers = Group & {
  users: UserMinimised[];
};
