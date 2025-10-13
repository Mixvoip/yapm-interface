import type { AxiosResponse } from "axios";
import { publicApi } from "boot/axios";
import type { LoginRequest } from "src/types/Requests/Auth/LoginRequest";
import type { RefreshTokenRequest } from "src/types/Requests/Auth/RefreshTokenRequest";
import type { RegisterRequest } from "src/types/Requests/Auth/RegisterRequest";
import type { LoginResponse } from "src/types/Responses/Auth/LoginResponse";
import type { RefreshTokenResponse } from "src/types/Responses/Auth/RefreshTokenResponse";

export default class AuthService {
  static login(data: LoginRequest): Promise<AxiosResponse<LoginResponse>> {
    type T = LoginResponse;
    type R = AxiosResponse<T>;
    type D = LoginRequest;
    return publicApi.post<T, R, D>("/login_check", data);
  }

  static refreshToken(data: RefreshTokenRequest): Promise<AxiosResponse<RefreshTokenResponse>> {
    type T = RefreshTokenResponse;
    type R = AxiosResponse<T>;
    type D = RefreshTokenRequest;
    return publicApi.post<T, R, D>("/token/refresh", data);
  }

  static register(token: string, data: RegisterRequest): Promise<AxiosResponse<never>> {
    type T = never;
    type R = AxiosResponse<T>;
    type D = RegisterRequest;

    return publicApi.post<T, R, D>(`/register/${token}`, data);
  }
}
