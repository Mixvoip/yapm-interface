import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import type { UserPermissionWithPartialDto } from "src/types/Requests/User/UserPermissionWithPartialDto";

export type RequestUserPermission = UserPermissionDto | UserPermissionWithPartialDto;
