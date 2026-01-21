import type { Password } from "src/types/Password/Password";
import type { PasswordGroupPermission } from "src/types/Password/PasswordGroupPermission";
import type { UserShare } from "src/types/User/UserShare";

export type PasswordWithGroups = Password & {
  groups: PasswordGroupPermission[];
  users?: UserShare[];
};
