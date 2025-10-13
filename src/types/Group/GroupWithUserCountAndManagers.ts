import type { GroupWithUserCount } from "src/types/Group/GroupWithUserCount";
import type { UserMinimised } from "src/types/User/UserMinimised";

export type GroupWithUserCountAndManagers = GroupWithUserCount & {
  managers: UserMinimised[];
};
