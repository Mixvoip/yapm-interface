import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { PasswordWithGroups } from "src/types/Password/PasswordWithGroups";
import type { CreateFolderRequest } from "src/types/Requests/Folder/CreateFolderRequest";
import type { PatchFolderPermissionsRequest } from "src/types/Requests/Folder/PatchFolderPermissionsRequest";
import type { PatchFolderRequest } from "src/types/Requests/Folder/PatchFolderRequest";
import type { SearchRequest } from "src/types/Requests/SearchRequest";
import type { ChangelogSummaryResponse } from "src/types/Responses/Changelog/ChangelogSummaryResponse";
import type { GetChangelogResponse } from "src/types/Responses/Changelog/GetChangelogResponse";
import type { CreateFolderResponse } from "src/types/Responses/Folder/CreateFolderResponse";
import type { GetFolderResponse } from "src/types/Responses/Folder/GetFolderResponse";
import type { GetStructureResponse } from "src/types/Responses/Folder/GetStructureResponse";
import type { PatchFolderPermissionsResponse } from "src/types/Responses/Folder/PatchFolderPermissionsResponse";
import type { PatchFolderResponse } from "src/types/Responses/Folder/PatchFolderResponse";
import type { SearchResponse } from "src/types/Responses/Folder/SearchResponse";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export default class FolderService {
  static #baseUrl = "/folders";

  static getFolder(folderId: string): Promise<AxiosResponse<GetFolderResponse>> {
    return api.get<GetFolderResponse>(`${this.#baseUrl}/${folderId}`);
  }

  static createFolder(createRequest: CreateFolderRequest): Promise<AxiosResponse<CreateFolderResponse>> {
    type T = CreateFolderResponse;
    type R = AxiosResponse<T>;
    type D = CreateFolderRequest;

    return api.post<T, R, D>(this.#baseUrl, createRequest);
  }

  static patchFolder(id: string, patchRequest: PatchFolderRequest): Promise<AxiosResponse<PatchFolderResponse>> {
    type T = PatchFolderResponse;
    type R = AxiosResponse<T>;
    type D = PatchFolderRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}`, patchRequest);
  }

  static getStructure(folderId: string): Promise<AxiosResponse<GetStructureResponse>> {
    return api.get<GetStructureResponse>(`${this.#baseUrl}/${folderId}/structure`);
  }

  static getChangelogSummary(id: string, all: boolean = false): Promise<AxiosResponse<ChangelogSummaryResponse>> {
    return api.get<ChangelogSummaryResponse>(`${this.#baseUrl}/${id}/changelogs`, { params: { all } });
  }

  static getChangelog(id: string, logId: string): Promise<AxiosResponse<GetChangelogResponse>> {
    return api.get<GetChangelogResponse>(`${this.#baseUrl}/${id}/changelogs/${logId}`);
  }

  static patchPermissions(
    id: string,
    data: PatchFolderPermissionsRequest
  ): Promise<AxiosResponse<PatchFolderPermissionsResponse>> {
    type T = PatchFolderPermissionsResponse;
    type R = AxiosResponse<T>;
    type D = PatchFolderPermissionsRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}/permissions`, data);
  }

  static getPasswords(id: string): Promise<AxiosResponse<PasswordWithGroups[]>> {
    return api.get<PasswordWithGroups[]>(`${this.#baseUrl}/${id}/passwords`);
  }

  static deleteFolder(id: string, authData: AuthenticationData): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/delete`, authData);
  }

  static searchFolders(searchRequest: SearchRequest): Promise<AxiosResponse<SearchResponse>> {
    return api.get<SearchResponse>(`${this.#baseUrl}/search`, { params: searchRequest });
  }

  static searchFoldersFromUrl(url: string): Promise<AxiosResponse<SearchResponse>> {
    return api.get<SearchResponse>(url);
  }
}
