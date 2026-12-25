import {
  apiClient,
  executeApiRequest,
  setInMemoryAccessToken,
} from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapUser } from "./mappers";
import type { User, UserRole } from "@/types";

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
  role?: Extract<UserRole, "customer" | "pharmacy_owner" | "delivery">;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp: string;
  newPassword: string;
}

const MOCK_ACTIVE_USER_ID_KEY = "pharmez_mock_user_id";

export const authApi = {
  async login(payload: LoginPayload): Promise<{ user: User }> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<{
          user: unknown;
          accessToken?: string;
        }>("/auth/login", {
          email: payload.email.trim(),
          password: payload.password,
        });
        if (data.accessToken) {
          setInMemoryAccessToken(data.accessToken);
        }
        return { user: mapUser(data.user) };
      },
      async () => {
        const db = getMockDb();
        const found = db.users.find(
          (u) => u.email.toLowerCase() === payload.email.toLowerCase()
        );
        if (!found) {
          throw { statusCode: 401, message: "Invalid email or password." };
        }
        if (found.status === "suspended") {
          throw { statusCode: 403, message: "Account is suspended. Contact admin." };
        }
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(MOCK_ACTIVE_USER_ID_KEY, found.id);
        }
        return { user: found };
      }
    );
  },

  async loginAsDemoRole(role: UserRole): Promise<{ user: User }> {
    return executeApiRequest(
      async () => {
        throw {
          statusCode: 403,
          message: "Demo switcher is disabled in live API mode. Please sign in with credentials.",
        };
      },
      async () => {
        const db = getMockDb();
        const found = db.users.find((u) => u.role === role) ?? db.users[0];
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(MOCK_ACTIVE_USER_ID_KEY, found.id);
        }
        return { user: found };
      }
    );
  },

  async register(payload: RegisterPayload): Promise<{ user: User }> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<{
          user: unknown;
          accessToken?: string;
        }>("/auth/register", {
          name: payload.name.trim(),
          email: payload.email.trim(),
          phone: payload.phone?.trim(),
          password: payload.password,
        });
        if (data.accessToken) {
          setInMemoryAccessToken(data.accessToken);
        }
        return { user: mapUser(data.user) };
      },
      async () => {
        const db = getMockDb();
        const exists = db.users.some(
          (u) => u.email.toLowerCase() === payload.email.toLowerCase()
        );
        if (exists) {
          throw { statusCode: 409, message: "An account with this email already exists." };
        }
        const newUser: User = {
          id: `usr-${Date.now()}`,
          name: payload.name,
          email: payload.email,
          phone: payload.phone,
          role: payload.role ?? "customer",
          status: "active",
          createdAt: new Date().toISOString(),
        };
        db.users.unshift(newUser);
        saveMockDb(db);
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(MOCK_ACTIVE_USER_ID_KEY, newUser.id);
        }
        return { user: newUser };
      }
    );
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<{ message: string }> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<{ message?: string }>(
          "/auth/forgot-password",
          payload
        );
        return {
          message:
            data?.message ??
            `Password recovery OTP instructions sent to ${payload.email}.`,
        };
      },
      async () => ({
        message: `Password recovery instructions sent to ${payload.email}.`,
      })
    );
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<{ message: string }> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<{ message?: string }>(
          "/auth/reset-password",
          payload
        );
        return {
          message: data?.message ?? "Password updated successfully.",
        };
      },
      async () => ({
        message: "Password reset completed.",
      })
    );
  },

  async getSession(): Promise<{ user: User | null }> {
    return executeApiRequest(
      async () => {
        try {
          const { data } = await apiClient.get<{ user: unknown }>("/auth/me");
          return { user: data?.user ? mapUser(data.user) : null };
        } catch (err) {
          const code = (err as { statusCode?: number })?.statusCode;
          if (code === 401 || code === 403) {
            setInMemoryAccessToken(null);
            return { user: null };
          }
          return { user: null };
        }
      },
      async () => {
        const db = getMockDb();
        if (typeof window !== "undefined") {
          const savedId = window.sessionStorage.getItem(MOCK_ACTIVE_USER_ID_KEY);
          if (savedId === "logged_out") return { user: null };
          if (savedId) {
            const matched = db.users.find((u) => u.id === savedId);
            if (matched) return { user: matched };
          }
        }
        return { user: db.users[0] ?? null };
      }
    );
  },

  async logout(): Promise<void> {
    return executeApiRequest(
      async () => {
        try {
          await apiClient.post("/auth/logout", {});
        } finally {
          setInMemoryAccessToken(null);
        }
      },
      async () => {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(MOCK_ACTIVE_USER_ID_KEY, "logged_out");
        }
      }
    );
  },
};
