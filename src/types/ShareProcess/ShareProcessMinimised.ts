import type { Status } from "src/enums/ShareProcess/Status";
import type { TargetType } from "src/enums/ShareProcess/TargetType";
import type { RequestFolderGroupPermissionsWithName } from "src/types/Requests/Folder/RequestFolderGroupPermissionsWithName";
import type { RequestUserPermissionsWithName } from "src/types/Requests/User/RequestUserPermissionsWithName";

export type ShareProcessMinimised = {
  id: string;
  scopeId: string;
  metadata: string;
  targetType: TargetType;
  cascade: boolean;
  requestedGroups: RequestFolderGroupPermissionsWithName[];
  requestedUsers: RequestUserPermissionsWithName[];
  status: Status;
};
