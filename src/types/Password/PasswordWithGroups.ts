import type { Password } from "src/types/Password/Password";
import type { PasswordGroupPermission } from "src/types/Password/PasswordGroupPermission";

export type PasswordWithGroups = Password & {
  groups: PasswordGroupPermission[];
};
