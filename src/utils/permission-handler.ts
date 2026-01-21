import type { FolderGroupPermission } from "src/types/Folder/FolderGroupPermission";
import type { GroupPermission } from "src/types/Group/GroupPermission";
import { hasPartial } from "src/types/Group/guards";
import type { UserShare } from "src/types/User/UserShare";

export type ComparableGroup = {
  canWrite: boolean;
  partial?: boolean;
  name?: string;
  groupId?: string;
};

export class PermissionHandler {
  static checkWriteAccess(
    groups: GroupPermission[],
    groupIds: string[],
    users?: UserShare[],
    userId?: string
  ): boolean {
    // Check group write access
    const hasGroupWrite = groups.some((group) => groupIds.includes(group.id) && group.canWrite);
    if (hasGroupWrite) {
      return true;
    }

    // Check user write access
    if (users && userId) {
      const hasUserWrite = users.some((user) => user.id === userId && user.canWrite);
      if (hasUserWrite) {
        return true;
      }
    }

    return false;
  }

  static getLabel(canWrite: boolean): string {
    if (canWrite) {
      return "Read and write";
    }

    return "Read only";
  }

  static getIcon(canWrite: boolean): string {
    if (canWrite) {
      return "edit_note";
    }

    return "visibility";
  }

  static getColor(canWrite: boolean): string {
    if (canWrite) {
      return "secondary";
    }

    return "grey-6";
  }

  static compareGroups(a: ComparableGroup, b: ComparableGroup): number {
    if (hasPartial(a) && hasPartial(b)) {
      const rank = (g: FolderGroupPermission) => {
        if (!g.canWrite) {
          return g.partial ? 0 : 1;
        } else {
          return g.partial ? 2 : 3;
        }
      };
      const diff = rank(a) - rank(b);
      if (diff !== 0) {
        return diff;
      }
    } else if (a.canWrite !== b.canWrite) {
      return Number(a.canWrite) - Number(b.canWrite);
    }

    return (a.name ?? a.groupId ?? "").localeCompare(b.name ?? b.groupId ?? "");
  }
}
