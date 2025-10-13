import type { RequestFolderGroupPermission } from "src/types/Requests/Folder/RequestFolderGroupPermission";
import type { RequestGroupPermission } from "src/types/Requests/Group/RequestGroupPermission";
import type { RequestVaultGroupPermission } from "src/types/Requests/Vault/RequestVaultGroupPermission";

export function hasPartial(group: RequestGroupPermission): group is RequestFolderGroupPermission {
  return "partial" in group;
}

export function isFolderArray(arr: RequestGroupPermission[]): arr is RequestFolderGroupPermission[] {
  return arr.length > 0 && arr.every((group) => "partial" in group);
}

export function isVaultArray(arr: RequestGroupPermission[]): arr is RequestVaultGroupPermission[] {
  return arr.length > 0 && arr.every((group) => "partial" in group);
}
