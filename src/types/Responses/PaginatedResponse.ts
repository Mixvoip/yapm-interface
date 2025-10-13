import type { Pagination } from "src/types/Responses/Pagination";

export type PaginatedResponse<T> = {
  data: T[];
  pagination: Pagination;
};
