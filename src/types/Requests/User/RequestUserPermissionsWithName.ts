import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";

export type RequestUserPermissionsWithName = UserPermissionWithPartialDto & {
  username: string;
  email: string;
};
