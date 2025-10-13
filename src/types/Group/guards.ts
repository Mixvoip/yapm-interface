import type { FolderGroupPermission } from "src/types/Folder/FolderGroupPermission";
import type { GroupPermission } from "src/types/Group/GroupPermission";
import type { ComparableGroup } from "src/utils/permission-handler";

export function hasPartial(group: GroupPermission | ComparableGroup): group is FolderGroupPermission {
  return "partial" in group;
}
