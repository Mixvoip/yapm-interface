import type { Searchable } from "src/types/Requests/Searchable";

export type GetUsersTableRequest = Searchable & {
  displayType: "table";
};
