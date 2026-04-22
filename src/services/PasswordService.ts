import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { CreatePasswordRequest } from "src/types/Requests/Password/CreatePasswordRequest";
import type { ImportPasswordsRequest } from "src/types/Requests/Password/ImportPasswordsRequest";
import type { MovePasswordRequest } from "src/types/Requests/Password/MovePasswordRequest";
import type { PatchPasswordRequest } from "src/types/Requests/Password/PatchPasswordRequest";
import type { PatchPasswordPermissionsRequest } from "src/types/Requests/Password/PatchPermissionsRequest";
import type { PatchSensitiveDataRequest } from "src/types/Requests/Password/PatchSensitiveDataRequest";
import type { SearchRequest } from "src/types/Requests/SearchRequest";
import type { ChangelogSummaryResponse } from "src/types/Responses/Changelog/ChangelogSummaryResponse";
import type { GetChangelogResponse } from "src/types/Responses/Changelog/GetChangelogResponse";
import type { CreatePasswordResponse } from "src/types/Responses/Password/CreatePasswordResponse";
import type { GetPasswordResponse } from "src/types/Responses/Password/GetPasswordResponse";
import type { GetSensitiveDataResponse } from "src/types/Responses/Password/GetSensitiveDataResponse";
import type { GetTotpDataResponse } from "src/types/Responses/Password/GetTotpDataResponse";
import type { ImportPasswordsResponse } from "src/types/Responses/Password/ImportPasswordsResponse";
import type { PatchPasswordResponse } from "src/types/Responses/Password/PatchPasswordResponse";
import type { SearchResponse } from "src/types/Responses/Password/SearchResponse";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export default class PasswordService {
  static #baseUrl = "/passwords";

  static getPassword(passwordId: string): Promise<AxiosResponse<GetPasswordResponse>> {
    return api.get<GetPasswordResponse>(`${this.#baseUrl}/${passwordId}`);
  }

  static createPassword(createRequest: CreatePasswordRequest): Promise<AxiosResponse<CreatePasswordResponse>> {
    type T = CreatePasswordResponse;
    type R = AxiosResponse<T>;
    type D = CreatePasswordRequest;

    return api.post<T, R, D>(this.#baseUrl, createRequest);
  }

  static patchPassword(id: string, patchRequest: PatchPasswordRequest): Promise<AxiosResponse<PatchPasswordResponse>> {
    type T = PatchPasswordResponse;
    type R = AxiosResponse<T>;
    type D = PatchPasswordRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}`, patchRequest);
  }

  static getSensitiveData(id: string, authData: AuthenticationData): Promise<AxiosResponse<GetSensitiveDataResponse>> {
    type T = GetSensitiveDataResponse;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/sensitive`, authData);
  }

  static getTotpData(id: string, authData: AuthenticationData): Promise<AxiosResponse<GetTotpDataResponse>> {
    type T = GetTotpDataResponse;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/totp`, authData);
  }

  static getChangelogSummary(id: string, all: boolean = false): Promise<AxiosResponse<ChangelogSummaryResponse>> {
    return api.get<ChangelogSummaryResponse>(`${this.#baseUrl}/${id}/changelogs`, { params: { all } });
  }

  static getChangelog(id: string, logId: string): Promise<AxiosResponse<GetChangelogResponse>> {
    return api.get<GetChangelogResponse>(`${this.#baseUrl}/${id}/changelogs/${logId}`);
  }

  static searchPasswords(searchRequest: SearchRequest): Promise<AxiosResponse<SearchResponse>> {
    return api.get<SearchResponse>(`${this.#baseUrl}/search`, { params: searchRequest });
  }

  static searchPasswordsFromUrl(url: string): Promise<AxiosResponse<SearchResponse>> {
    return api.get<SearchResponse>(url);
  }

  static patchSensitiveData(id: string, data: PatchSensitiveDataRequest): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = PatchSensitiveDataRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}/sensitive`, data);
  }

  static patchPermissions(id: string, data: PatchPasswordPermissionsRequest): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = PatchPasswordPermissionsRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}/permissions`, data);
  }

  static deletePassword(id: string, authData: AuthenticationData): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/delete`, authData);
  }

  static movePassword(id: string, data: MovePasswordRequest): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = MovePasswordRequest;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/move`, data);
  }

  static importPasswords(data: ImportPasswordsRequest): Promise<AxiosResponse<ImportPasswordsResponse>> {
    type T = ImportPasswordsResponse;
    type R = AxiosResponse<T>;
    type D = ImportPasswordsRequest;

    return api.post<T, R, D>(`${this.#baseUrl}/import`, data);
  }
}
