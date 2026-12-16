import ky from "ky";

import { env } from "@/configs/env";

export type TokenStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
  removeItem?: (key: string) => void | Promise<void>;
};

export type HttpClientConfig = {
  prefix: string;
  timeout: number;
  retryLimit: number;
};

const memoryTokens = new Map<string, string>();

const defaultTokenStorage: TokenStorage = {
  getItem: (key) => {
    if (typeof globalThis.localStorage !== "undefined") {
      return globalThis.localStorage.getItem(key);
    }
    return memoryTokens.get(key) ?? null;
  },
  setItem: (key, value) => {
    if (typeof globalThis.localStorage !== "undefined") {
      globalThis.localStorage.setItem(key, value);
      return;
    }
    memoryTokens.set(key, value);
  },
  removeItem: (key) => {
    if (typeof globalThis.localStorage !== "undefined") {
      globalThis.localStorage.removeItem(key);
      return;
    }
    memoryTokens.delete(key);
  },
};

const DEFAULT_CONFIG: HttpClientConfig = {
  prefix: env.apiUrl || "https://api.example.com",
  timeout: 15_000,
  retryLimit: 2,
};

let tokenStorage: TokenStorage = defaultTokenStorage;

export function configureTokenStorage(storage: TokenStorage): void {
  tokenStorage = storage;
}

type QueuedRequest = {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  for (const promise of failedQueue) {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  }
  failedQueue = [];
};

export function createHttpClient(config: HttpClientConfig = DEFAULT_CONFIG) {
  const baseUrl = config.prefix.replace(/\/+$/, "");

  return ky.create({
    prefix: baseUrl,
    timeout: config.timeout,
    retry: {
      limit: config.retryLimit,
      methods: ["get", "head", "options", "trace"],
      statusCodes: [408, 413, 429, 500, 502, 503, 504],
    },
    hooks: {
      beforeRequest: [
        async ({ request }) => {
          const token = await tokenStorage.getItem("accessToken");
          if (token) {
            request.headers.set("Authorization", `Bearer ${token}`);
          }
        },
      ],
      afterResponse: [
        async ({ response, retryCount }) => {
          if (response.status !== 401 || retryCount > 0) {
            return response;
          }

          if (isRefreshing) {
            return new Promise<string | null>((resolve, reject) => {
              failedQueue.push({ resolve, reject });
            }).then((token) => {
              if (!token) {
                throw new Error("Missing access token after refresh");
              }
              return ky.retry({ code: "TOKEN_REFRESHED" });
            });
          }

          isRefreshing = true;

          try {
            const refreshToken = await tokenStorage.getItem("refreshToken");

            if (!refreshToken) {
              processQueue(new Error("Missing refresh token"), null);
              return response;
            }

            const { accessToken, newRefreshToken } = await ky
              .post(`${baseUrl}/auth/refresh`, {
                json: { refreshToken },
              })
              .json<{ accessToken: string; newRefreshToken?: string }>();

            await tokenStorage.setItem("accessToken", accessToken);
            if (newRefreshToken) {
              await tokenStorage.setItem("refreshToken", newRefreshToken);
            }

            processQueue(null, accessToken);
            return ky.retry({ code: "TOKEN_REFRESHED" });
          } catch (refreshError) {
            processQueue(refreshError, null);
            throw refreshError;
          } finally {
            isRefreshing = false;
          }
        },
      ],
    },
  });
}

let currentClient = createHttpClient();

export function configureApiBaseUrl(url: string): void {
  currentClient = createHttpClient({ ...DEFAULT_CONFIG, prefix: url });
}

type KyClient = ReturnType<typeof createHttpClient>;

export const httpClient: KyClient = new Proxy(
  ((...args: Parameters<KyClient>) => currentClient(...args)) as KyClient,
  {
    apply(_target, _thisArg, args: Parameters<KyClient>) {
      return currentClient(...args);
    },
    get(_target, prop, receiver) {
      const value = Reflect.get(currentClient, prop, receiver);
      return typeof value === "function" ? value.bind(currentClient) : value;
    },
  },
);

export default httpClient;
