import type { RequestPasswordGroupPermission } from "src/types/Requests/Password/RequestPasswordGroupPermission";

export type RequestFolderGroupPermission = RequestPasswordGroupPermission & {
  partial: boolean;
};
