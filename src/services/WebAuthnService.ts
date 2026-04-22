import type { AxiosResponse } from "axios";
import { api, publicApi } from "boot/axios";
import type { ClientEncryptedData } from "src/types/Encryption/ClientEncryptedData";
import type { CompleteRegistrationRequest } from "src/types/Requests/WebAuthn/CompleteRegistrationRequest";
import type { LoginResponse } from "src/types/Responses/Auth/LoginResponse";
import type { AuthenticationOptionsResponse } from "src/types/Responses/WebAuthn/AuthenticationOptionsResponse";
import type { DiscoverableLoginOptionsResponse } from "src/types/Responses/WebAuthn/DiscoverableLoginOptionsResponse";
import type { GetCredentialsResponse } from "src/types/Responses/WebAuthn/GetCredentialsResponse";
import type { LoginOptionsResponse } from "src/types/Responses/WebAuthn/LoginOptionsResponse";
import type { RegistrationOptionsResponse } from "src/types/Responses/WebAuthn/RegistrationOptionsResponse";
import type { SerializedAuthenticationCredential } from "src/types/WebAuthn/WebAuthnJson";

export default class WebAuthnService {
  static #baseUrl = "/webauthn";

  // ============================
  // Registration (authenticated)
  // ============================

  static getRegistrationOptions(): Promise<AxiosResponse<RegistrationOptionsResponse>> {
    return api.get<RegistrationOptionsResponse>(`${this.#baseUrl}/register/options`);
  }

  static completeRegistration(data: CompleteRegistrationRequest): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = CompleteRegistrationRequest;

    return api.post<T, R, D>(`${this.#baseUrl}/register/verify`, data);
  }

  // ============================
  // Credential management (authenticated)
  // ============================

  static getCredentials(): Promise<AxiosResponse<GetCredentialsResponse>> {
    return api.get<GetCredentialsResponse>(`${this.#baseUrl}/credentials`);
  }

  static deleteCredential(id: string, encryptedPassword: ClientEncryptedData): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = ClientEncryptedData;

    return api.post<T, R, D>(`${this.#baseUrl}/credentials/${id}/delete`, encryptedPassword);
  }

  static patchCredential(id: string, data: { cacheOnUse: boolean }): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = { cacheOnUse: boolean };

    return api.patch<T, R, D>(`${this.#baseUrl}/credentials/${id}`, data);
  }

  // ============================
  // Authentication options (authenticated, for sensitive operations)
  // ============================

  static getAuthenticationOptions(): Promise<AxiosResponse<AuthenticationOptionsResponse>> {
    return api.get<AuthenticationOptionsResponse>(`${this.#baseUrl}/authenticate/options`);
  }

  // ============================
  // Login (public)
  // ============================

  static getDiscoverableLoginOptions(): Promise<AxiosResponse<DiscoverableLoginOptionsResponse>> {
    return publicApi.get<DiscoverableLoginOptionsResponse>(`${this.#baseUrl}/login/discoverable/options`);
  }

  static getLoginOptions(email: string): Promise<AxiosResponse<LoginOptionsResponse>> {
    type T = LoginOptionsResponse;
    type R = AxiosResponse<T>;
    type D = { email: string };

    return publicApi.post<T, R, D>(`${this.#baseUrl}/login/options`, { email });
  }

  static completeLogin(data: {
    sessionToken: string;
    credential: SerializedAuthenticationCredential;
  }): Promise<AxiosResponse<LoginResponse>> {
    type T = LoginResponse;
    type R = AxiosResponse<T>;
    type D = { sessionToken: string; credential: SerializedAuthenticationCredential };

    return publicApi.post<T, R, D>(`${this.#baseUrl}/login/verify`, data);
  }
}
