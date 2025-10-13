import "./components.d.ts";

declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV: string;
    VUE_ROUTER_MODE: "hash" | "history" | "abstract" | undefined;
    VUE_ROUTER_BASE: string | undefined;
    BASE_URL: string;
    API_BASE_URL: string;
    KEEP_CONSOLE_LOGS: string;
    DEV_HOST: string;
    SERVER_PUBLIC_KEY: string;
    SERVICE_WORKER_FILE?: string;
  }
}
