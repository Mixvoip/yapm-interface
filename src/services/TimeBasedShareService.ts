import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { CreateTimeBasedShareRequest } from "src/types/Requests/TimeBasedShare/CreateTimeBasedShareRequest";
import type { CreateTimeBasedShareResponse } from "src/types/Responses/TimeBasedShare/CreateTimeBasedShareResponse";
import type {
  GetTimeBasedShareSensitiveDataResponse
} from "src/types/Responses/TimeBasedShare/GetTimeBasedShareSensitiveDataResponse";
import type { TimeBasedShare } from "src/types/TimeBasedShare/TimeBasedShare";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export default class TimeBasedShareService {
  static #baseUrl = "/time-based-shares";

  static create(request: CreateTimeBasedShareRequest): Promise<AxiosResponse<CreateTimeBasedShareResponse>> {
    type T = CreateTimeBasedShareResponse;
    type R = AxiosResponse<T>;
    type D = CreateTimeBasedShareRequest;

    return api.post<T, R, D>(this.#baseUrl, request);
  }

  static get(id: string): Promise<AxiosResponse<TimeBasedShare>> {
    return api.get<TimeBasedShare>(`${this.#baseUrl}/${id}`);
  }

  static getSensitiveData(
    id: string,
    authData: AuthenticationData
  ): Promise<AxiosResponse<GetTimeBasedShareSensitiveDataResponse>> {
    type T = GetTimeBasedShareSensitiveDataResponse;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/sensitive-data`, authData);
  }

  static getMyShares(): Promise<AxiosResponse<TimeBasedShare[]>> {
    return api.get<TimeBasedShare[]>(`${this.#baseUrl}/my-shares`);
  }

  static revoke(id: string): Promise<AxiosResponse<void>> {
    return api.post(`${this.#baseUrl}/${id}/revoke`);
  }
}
