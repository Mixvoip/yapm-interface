import type { Searchable } from "src/types/Requests/Searchable";

export type GetGroupsTableRequest = Searchable & {
  displayType: "table";
};
