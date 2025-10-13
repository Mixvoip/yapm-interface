import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { GetAuditLogListRequest } from "src/types/Requests/AuditLog/GetAuditLogListRequest";
import type { GetAuditLogListResponse } from "src/types/Responses/AuditLog/GetAuditLogListResponse";

export default class AuditLogService {
  static #baseUrl = "/audit-logs";

  static getAuditLogsList(request: GetAuditLogListRequest): Promise<AxiosResponse<GetAuditLogListResponse>> {
    return api.get<GetAuditLogListResponse>(this.#baseUrl, { params: request });
  }

  static getAuditLogsListFromUrl(url: string): Promise<AxiosResponse<GetAuditLogListResponse>> {
    return api.get<GetAuditLogListResponse>(url);
  }
}
