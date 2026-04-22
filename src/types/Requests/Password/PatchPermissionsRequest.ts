import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";
import type { UserPermissionDto } from "src/types/Requests/User/UserPermissionDto";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export type PatchPasswordPermissionsRequest = {
  authData: AuthenticationData;
  groups: RequestPasswordGroupPermission[];
  userPermissions?: UserPermissionDto[];
};
