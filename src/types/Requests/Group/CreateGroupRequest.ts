export type CreateGroupRequest = {
  name: string;
  managers: string[];
  users?: string[];
};
