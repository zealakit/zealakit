import axios from "axios";

export type TokenStorage = {
  getItem: (key: string) => string | null | Promise<string | null>;
  setItem: (key: string, value: string) => void | Promise<void>;
  removeItem?: (key: string) => void | Promise<void>;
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

let apiBaseUrl = "https://api.example.com";
let tokenStorage: TokenStorage = defaultTokenStorage;

export function configureApiBaseUrl(url: string): void {
  apiBaseUrl = url;
  apiClient.defaults.baseURL = url;
}

export function configureTokenStorage(storage: TokenStorage): void {
  tokenStorage = storage;
}

type QueuedRequest = {
  resolve: (token: string | null) => void;
  reject: (error: unknown) => void;
};

type RetryableRequest = {
  _retry?: boolean;
  headers?: {
    Authorization?: string;
  };
};

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json",
  },
});

let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.request.use(
  async (config) => {
    const token = await tokenStorage.getItem("accessToken");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequest | undefined;

    if (error.response?.status !== 401 || originalRequest?._retry || !originalRequest) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string | null>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then((token) => {
          if (token) {
            originalRequest.headers ??= {};
            originalRequest.headers.Authorization = `Bearer ${token}`;
          }
          return apiClient(originalRequest);
        })
        .catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await tokenStorage.getItem("refreshToken");

      if (!refreshToken) {
        processQueue(error, null);
        // TODO: handle unauthorized (clear session, redirect to login, etc.)
        return Promise.reject(error);
      }

      const base = apiClient.defaults.baseURL ?? apiBaseUrl;
      const response = await axios.post(`${base}/auth/refresh`, {
        refreshToken,
      });
      const { accessToken, newRefreshToken } = response.data as {
        accessToken: string;
        newRefreshToken?: string;
      };

      await tokenStorage.setItem("accessToken", accessToken);
      if (newRefreshToken) {
        await tokenStorage.setItem("refreshToken", newRefreshToken);
      }

      processQueue(null, accessToken);

      originalRequest.headers ??= {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      // TODO: handle unauthorized (clear session, redirect to login, etc.)
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);

export default apiClient;
