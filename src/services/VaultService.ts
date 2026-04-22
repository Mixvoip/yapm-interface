import type { AxiosResponse } from "axios";
import { api } from "boot/axios";
import type { CreateVaultRequest } from "src/types/Requests/Vault/CreateVaultRequest";
import type { PatchVaultPermissionsRequest } from "src/types/Requests/Vault/PatchVaultPermissionsRequest";
import type { PatchVaultRequest } from "src/types/Requests/Vault/PatchVaultRequest";
import type { ChangelogSummaryResponse } from "src/types/Responses/Changelog/ChangelogSummaryResponse";
import type { GetChangelogResponse } from "src/types/Responses/Changelog/GetChangelogResponse";
import type { CreateVaultResponse } from "src/types/Responses/Vault/CreateVaultResponse";
import type { GetStructureResponse } from "src/types/Responses/Vault/GetStructureResponse";
import type { GetVaultResponse } from "src/types/Responses/Vault/GetVaultResponse";
import type { PatchVaultPermissionsResponse } from "src/types/Responses/Vault/PatchVaultPermissionsResponse";
import type { PatchVaultResponse } from "src/types/Responses/Vault/PatchVaultResponse";
import type { AuthenticationData } from "src/types/WebAuthn/AuthenticationData";

export default class VaultService {
  static #baseUrl = "/vaults";

  static getStructure(vaultId: string): Promise<AxiosResponse<GetStructureResponse>> {
    return api.get<GetStructureResponse>(`${this.#baseUrl}/${vaultId}/structure`);
  }

  static getChangelogSummary(id: string, all: boolean = false): Promise<AxiosResponse<ChangelogSummaryResponse>> {
    return api.get<ChangelogSummaryResponse>(`${this.#baseUrl}/${id}/changelogs`, { params: { all } });
  }

  static getChangelog(id: string, logId: string): Promise<AxiosResponse<GetChangelogResponse>> {
    return api.get<GetChangelogResponse>(`${this.#baseUrl}/${id}/changelogs/${logId}`);
  }

  static patchPermissions(
    id: string,
    data: PatchVaultPermissionsRequest
  ): Promise<AxiosResponse<PatchVaultPermissionsResponse>> {
    type T = PatchVaultPermissionsResponse;
    type R = AxiosResponse<T>;
    type D = PatchVaultPermissionsRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}/permissions`, data);
  }

  static getVault(vaultId: string): Promise<AxiosResponse<GetVaultResponse>> {
    return api.get<GetVaultResponse>(`${this.#baseUrl}/${vaultId}`);
  }

  static createVault(createRequest: CreateVaultRequest): Promise<AxiosResponse<CreateVaultResponse>> {
    type T = CreateVaultResponse;
    type R = AxiosResponse<T>;
    type D = CreateVaultRequest;

    return api.post<T, R, D>(this.#baseUrl, createRequest);
  }

  static patchVault(id: string, patchRequest: PatchVaultRequest): Promise<AxiosResponse<PatchVaultResponse>> {
    type T = PatchVaultResponse;
    type R = AxiosResponse<T>;
    type D = PatchVaultRequest;

    return api.patch<T, R, D>(`${this.#baseUrl}/${id}`, patchRequest);
  }

  static deleteVault(id: string, authData: AuthenticationData): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = AuthenticationData;

    return api.post<T, R, D>(`${this.#baseUrl}/${id}/delete`, authData);
  }
}
