import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { ChangePasswordRequest } from "src/types/Requests/User/ChangePasswordRequest";
import type { CreateUserRequest } from "src/types/Requests/User/CreateUserRequest";
import type { GetUsersListRequest } from "src/types/Requests/User/GetUsersListRequest";
import type { GetUsersTableRequest } from "src/types/Requests/User/GetUsersTableRequest";
import type { PatchUserRequest } from "src/types/Requests/User/PatchUserRequest";
import type { CreateUserResponse } from "src/types/Responses/User/CreateUserResponse";
import type { GetUserResponse } from "src/types/Responses/User/GetUserResponse";
import type { GetUsersListResponse } from "src/types/Responses/User/GetUsersListResponse";
import type { GetUsersTableResponse } from "src/types/Responses/User/GetUsersTableResponse";
import type { GetVaultsResponse } from "src/types/Responses/User/GetVaultsResponse";
import type { PatchUserResponse } from "src/types/Responses/User/PatchUserResponse";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export default class UserService {
  static #baseUrl = "/users";

  static getUsersList(search = "", activeOnly = false): Promise<AxiosResponse<GetUsersListResponse>> {
    const request: GetUsersListRequest = { search, activeOnly };

    return api.get<GetUsersListResponse>(this.#baseUrl, { params: request });
  }

  static getUsersTable(search = ""): Promise<AxiosResponse<GetUsersTableResponse>> {
    const request: GetUsersTableRequest = { search, displayType: "table" };

    return api.get<GetUsersTableResponse>(this.#baseUrl, { params: request });
  }

  static getUser(id: string): Promise<AxiosResponse<GetUserResponse>> {
    return api.get<GetUserResponse>(`${this.#baseUrl}/${id}`);
  }

  static createUser(createRequest: CreateUserRequest): Promise<AxiosResponse<CreateUserResponse>> {
    type T = CreateUserResponse;
    type R = AxiosResponse<T>;
    type D = CreateUserRequest;

    return api.post<T, R, D>(this.#baseUrl, createRequest);
  }

  static blockUser(id: string): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = never;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/block`);
  }

  static unblockUser(id: string): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = never;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/unblock`);
  }

  static resetUser(id: string, authData: AuthenticationData): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/reset`, authData);
  }

  static patchUser(id: string, patchRequest: PatchUserRequest): Promise<AxiosResponse<PatchUserResponse>> {
    type T = PatchUserResponse;
    type R = AxiosResponse<T>;
    type D = PatchUserRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}`, patchRequest);
  }

  static getVaults(id: string): Promise<AxiosResponse<GetVaultsResponse>> {
    return api.get<GetVaultsResponse>(`${this.#baseUrl}/${id}/vaults`);
  }

  static changePassword(request: ChangePasswordRequest): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = ChangePasswordRequest;

    return api.post<T, R, D>("/change-password", request);
  }
}
