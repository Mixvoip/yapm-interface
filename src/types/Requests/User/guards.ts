import type { RequestUserPermission } from "src/types/Requests/User/RequestUserPermission";
import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";

export function hasUserPartial(user: RequestUserPermission): user is UserPermissionWithPartialDto {
  return "partial" in user;
}
