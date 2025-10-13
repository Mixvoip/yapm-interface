import type { AuditLog } from "src/types/AuditLog/AuditLog";
import type { PaginatedResponse } from "src/types/Responses/PaginatedResponse";

export type GetAuditLogListResponse = PaginatedResponse<AuditLog>;
