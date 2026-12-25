import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from "axios";
import type { ApiError } from "@/types";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

/**
 * Memory-only short-lived access token paired with HttpOnly cookies from NestJS.
 * Never persisted to localStorage/sessionStorage.
 */
let inMemoryAccessToken: string | null = null;

export function setInMemoryAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getInMemoryAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function isMockApiMode(): boolean {
  if (typeof process !== "undefined" && process.env?.VITEST) {
    return true;
  }
  return process.env.NEXT_PUBLIC_API_MODE !== "live";
}

const PROTECTED_PORTAL_PREFIXES = [
  "/pharmacy",
  "/admin",
  "/delivery",
  "/orders",
  "/checkout",
  "/prescriptions",
  "/profile",
  "/addresses",
  "/favorites",
  "/notifications",
  "/chats",
  "/complaints",
  "/tickets",
];

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PORTAL_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof document !== "undefined") {
    const localeMatch = document.cookie.match(/(?:^|;\s*)pharmez_locale=(ar|en)/);
    const locale = localeMatch?.[1] ?? "en";
    config.headers["Accept-Language"] = locale;
  }
  if (inMemoryAccessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }
  if (config.data instanceof FormData && config.headers) {
    delete config.headers["Content-Type"];
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function attemptSilentRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(
        `${API_BASE_URL}/auth/refresh`,
        {},
        { withCredentials: true, timeout: 10000 }
      )
      .then((res) => {
        const envelope = res.data as {
          success?: boolean;
          data?: { accessToken?: string };
          accessToken?: string;
        };
        const nextToken =
          envelope?.data?.accessToken ?? envelope?.accessToken ?? null;
        if (nextToken) {
          setInMemoryAccessToken(nextToken);
        }
        return nextToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (
      payload &&
      typeof payload === "object" &&
      "success" in payload &&
      "data" in payload &&
      !(response.config.responseType === "blob" || response.config.responseType === "text")
    ) {
      response.data = (payload as { data: unknown }).data;
    }
    return response;
  },
  async (error: AxiosError<Partial<ApiError>>) => {
    const originalConfig = error.config as
      | (InternalAxiosRequestConfig & { _retried?: boolean })
      | undefined;
    const statusCode = error.response?.status ?? 500;
    const reqUrl = originalConfig?.url ?? "";
    const isAuthEndpoint =
      reqUrl.includes("/auth/login") ||
      reqUrl.includes("/auth/register") ||
      reqUrl.includes("/auth/refresh") ||
      reqUrl.includes("/auth/logout");

    // Attempt silent refresh once on 401 when appropriate
    if (
      statusCode === 401 &&
      !isMockApiMode() &&
      originalConfig &&
      !originalConfig._retried &&
      !isAuthEndpoint &&
      !reqUrl.includes("/auth/me")
    ) {
      originalConfig._retried = true;
      const refreshedToken = await attemptSilentRefresh();
      if (refreshedToken) {
        originalConfig.headers.Authorization = `Bearer ${refreshedToken}`;
        return apiClient.request(originalConfig);
      }
    }

    const rawMsg = error.response?.data?.message ?? error.message;
    const message = Array.isArray(rawMsg)
      ? rawMsg.join(", ")
      : rawMsg
        ? String(rawMsg)
        : "An unexpected network error occurred.";

    const normalizedError: ApiError = {
      statusCode,
      message,
      errors: error.response?.data?.errors,
    };

    if (
      typeof window !== "undefined" &&
      statusCode === 401 &&
      !isMockApiMode() &&
      !reqUrl.includes("/auth/me") &&
      !isAuthEndpoint &&
      isProtectedPath(window.location.pathname)
    ) {
      window.location.href = "/unauthorized";
    }

    return Promise.reject(normalizedError);
  }
);

export async function simulateLatency(ms = 140): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function executeApiRequest<T>(
  realRequest: () => Promise<T>,
  mockRequest: () => Promise<T>
): Promise<T> {
  if (isMockApiMode()) {
    await simulateLatency(120);
    return mockRequest();
  }
  return realRequest();
}
