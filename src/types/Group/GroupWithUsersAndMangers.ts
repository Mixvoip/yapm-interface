import type { GroupWithUsers } from "src/types/Group/GroupWithUsers";
import type { UserMinimised } from "src/types/User/UserMinimised";

export type GroupWithUsersAndMangers = GroupWithUsers & {
  managers: UserMinimised[];
};
