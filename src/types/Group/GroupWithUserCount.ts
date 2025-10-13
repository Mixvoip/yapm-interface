import type { Group } from "src/types/Group/Group";

export type GroupWithUserCount = Group & {
  userCount: number;
};
