import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { CreateGroupRequest } from "src/types/Requests/Group/CreateGroupRequest";
import type { GetGroupsTableRequest } from "src/types/Requests/Group/GetGroupsTableRequest";
import type { PatchGroupRequest } from "src/types/Requests/Group/PatchGroupRequest";
import type { Searchable } from "src/types/Requests/Searchable";
import type { CreateGroupResponse } from "src/types/Responses/Group/CreateGroupResponse";
import type { GetGroupResponse } from "src/types/Responses/Group/GetGroupResponse";
import type { GetGroupsListResponse } from "src/types/Responses/Group/GetGroupsListResponse";
import type { GetGroupsTableResponse } from "src/types/Responses/Group/GetGroupsTableResponse";
import type { PatchGroupResponse } from "src/types/Responses/Group/PatchGroupResponse";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export default class GroupService {
  static #baseUrl = "/groups";

  static getGroupsList(search = ""): Promise<AxiosResponse<GetGroupsListResponse>> {
    const request: Searchable = { search };

    return api.get<GetGroupsListResponse>(this.#baseUrl, { params: request });
  }

  static getGroupsTable(search = ""): Promise<AxiosResponse<GetGroupsTableResponse>> {
    const request: GetGroupsTableRequest = { search, displayType: "table" };

    return api.get<GetGroupsTableResponse>(this.#baseUrl, { params: request });
  }

  static createGroup(createRequest: CreateGroupRequest): Promise<AxiosResponse<CreateGroupResponse>> {
    type T = CreateGroupResponse;
    type R = AxiosResponse<T>;
    type D = CreateGroupRequest;

    return api.post<T, R, D>(this.#baseUrl, createRequest);
  }

  static getGroup(id: string): Promise<AxiosResponse<GetGroupResponse>> {
    return api.get<GetGroupResponse>(`${this.#baseUrl}/${id}`);
  }

  static patchGroup(id: string, patchRequest: PatchGroupRequest): Promise<AxiosResponse<PatchGroupResponse>> {
    type T = PatchGroupResponse;
    type R = AxiosResponse<T>;
    type D = PatchGroupRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}`, patchRequest);
  }

  static deleteGroup(id: string, authData: AuthenticationData): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/delete`, authData);
  }
}
