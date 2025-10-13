import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { GetShareProcessListRequest } from "src/types/Requests/ShareProcess/GetShareProcessListRequest";
import type { GetShareProcessListResponse } from "src/types/Responses/ShareProcess/GetShareProcessListResponse";

export default class ShareProcessService {
  static #baseUrl = "/share-processes";

  static getShareProcessList(request: GetShareProcessListRequest): Promise<AxiosResponse<GetShareProcessListResponse>> {
    return api.get<GetShareProcessListResponse>(this.#baseUrl, { params: request });
  }

  static getShareProcessListFromUrl(url: string): Promise<AxiosResponse<GetShareProcessListResponse>> {
    return api.get<GetShareProcessListResponse>(url);
  }
}
