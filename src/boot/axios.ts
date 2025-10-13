import { defineBoot } from "#q-app/wrappers";
import axios, {
  type AxiosError,
  type AxiosInstance,
  type CreateAxiosDefaults,
  type InternalAxiosRequestConfig,
} from "axios";
import { useAuthStore } from "stores/auth-store";

declare module "vue" {
  interface ComponentCustomProperties {
    $axios: AxiosInstance;
    $api: AxiosInstance;
    $publicApi: AxiosInstance;
  }
}

interface AxiosRetryConfig<D = unknown> extends InternalAxiosRequestConfig<D> {
  _retry?: boolean;
}

interface AxiosErrorWithRetry extends AxiosError {
  config?: AxiosRetryConfig;
}

// Be careful when using SSR for cross-request state pollution
// due to creating a Singleton instance here;
// If any client changes this (global) instance, it might be a
// good idea to move this instance creation inside of the
// "export default () => {}" function below (which runs individually
// for each client)
const apiConfig: CreateAxiosDefaults = {
  baseURL: process.env.API_BASE_URL ?? "",
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
};
const api = axios.create(apiConfig);

api.interceptors.request.use((config) => {
  const auth = useAuthStore();
  if (auth.token !== null) {
    config.headers.Authorization = `Bearer ${auth.token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosErrorWithRetry) => {
    const auth = useAuthStore();
    const originalRequest = error.config;

    if (originalRequest === undefined) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && originalRequest._retry !== true && auth.refreshToken !== null) {
      originalRequest._retry = true;
      try {
        await auth.refresh();
      } catch {
        auth.logout("expired");
        return Promise.reject(new Error("Failed to refresh token."));
      }
      originalRequest.headers.Authorization = `Bearer ${auth.token}`;
      return api(originalRequest);
    }

    return Promise.reject(error);
  }
);
const publicApi = axios.create(apiConfig);

export default defineBoot(({ app }) => {
  // for use inside Vue files (Options API) through this.$axios and this.$api

  app.config.globalProperties.$axios = axios;
  // ^ ^ ^ this will allow you to use this.$axios (for Vue Options API form)
  //       so you won't necessarily have to import axios in each vue file

  app.config.globalProperties.$api = api;
  // ^ ^ ^ this will allow you to use this.$api (for Vue Options API form)
  //       so you can easily perform requests against your app's API

  app.config.globalProperties.$publicApi = publicApi;
});

export { api, publicApi };
