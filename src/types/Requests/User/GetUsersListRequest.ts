import type { Searchable } from "src/types/Requests/Searchable";

export type GetUsersListRequest = Searchable & {
  activeOnly: boolean;
};
