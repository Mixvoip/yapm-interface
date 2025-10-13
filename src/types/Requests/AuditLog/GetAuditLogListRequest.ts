import type { Searchable } from "src/types/Requests/Searchable";

export type GetAuditLogListRequest = Searchable & {
  page?: number;
  limit?: number;
  userId?: string;
  actionType?: string;
  startDate?: string;
  endDate?: string;
};
