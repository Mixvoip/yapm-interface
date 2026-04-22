import type { EditorFields } from "src/types/EditorFields";
import type { UserMinimised } from "src/types/User/UserMinimised";

export type User = UserMinimised &
  EditorFields & {
    managedGroupIds: string[];
    admin: boolean;
    verified: boolean;
    active: boolean;
    hasPasskeys: boolean;
  };
