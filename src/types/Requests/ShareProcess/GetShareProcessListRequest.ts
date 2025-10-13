import type { Searchable } from "src/types/Requests/Searchable";

export type GetShareProcessListRequest = Searchable & {
  page?: number;
  limit?: number;
  userEmail?: string;
  targetType?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
};
