import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import {
  mapAddress,
  mapFrontendRoleToBackend,
  mapUser,
  extractId,
} from "./mappers";
import type { AccountStatus, Address, User, UserRole } from "@/types";

export const usersApi = {
  async listUsers(params?: {
    search?: string;
    role?: UserRole | "all";
    status?: AccountStatus | "all";
  }): Promise<User[]> {
    return executeApiRequest(
      async () => {
        const query: Record<string, unknown> = { limit: 100 };
        if (params?.search) query.search = params.search;
        if (params?.role && params.role !== "all") {
          query.role = mapFrontendRoleToBackend(params.role);
        }
        if (params?.status && params.status !== "all") {
          query.status = params.status;
        }
        const { data } = await apiClient.get<unknown[]>("/users", { params: query });
        return Array.isArray(data) ? data.map(mapUser) : [];
      },
      async () => {
        const db = getMockDb();
        return db.users.filter((u) => {
          const matchSearch =
            !params?.search ||
            u.name.toLowerCase().includes(params.search.toLowerCase()) ||
            u.email.toLowerCase().includes(params.search.toLowerCase());
          const matchRole = !params?.role || params.role === "all" || u.role === params.role;
          const matchStatus =
            !params?.status || params.status === "all" || u.status === params.status;
          return matchSearch && matchRole && matchStatus;
        });
      }
    );
  },

  async updateProfile(_userId: string, payload: Partial<User>): Promise<User> {
    return executeApiRequest(
      async () => {
        const dto: Record<string, unknown> = {};
        if (payload.name !== undefined) dto.name = payload.name;
        if (payload.phone !== undefined) dto.phone = payload.phone;
        if (payload.avatarUrl !== undefined) dto.avatarUrl = payload.avatarUrl;
        const { data } = await apiClient.patch<unknown>("/users/me", dto);
        return mapUser(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.users.findIndex((u) => u.id === _userId);
        if (idx < 0) throw { statusCode: 404, message: "User not found" };
        db.users[idx] = { ...db.users[idx], ...payload };
        saveMockDb(db);
        return db.users[idx];
      }
    );
  },

  async updateUserStatus(userId: string, status: AccountStatus): Promise<User> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(`/users/${userId}/status`, {
          status,
          blocked: status === "suspended",
        });
        return mapUser(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.users.findIndex((u) => u.id === userId);
        if (idx < 0) throw { statusCode: 404, message: "User not found" };
        db.users[idx] = { ...db.users[idx], status };
        saveMockDb(db);
        return db.users[idx];
      }
    );
  },

  async listAddresses(_userId: string): Promise<Address[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/users/me/addresses");
        return Array.isArray(data) ? data.map(mapAddress) : [];
      },
      async () => {
        const db = getMockDb();
        return db.addresses.filter((a) => a.userId === _userId);
      }
    );
  },

  async createAddress(
    _userId: string,
    payload: Omit<Address, "id" | "userId">
  ): Promise<Address> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/users/me/addresses", {
          label: payload.label,
          governorate: payload.governorate,
          city: payload.city,
          street: payload.street,
          building: payload.building,
          floor: payload.floor,
          apartment: payload.apartment,
          phone: payload.phone,
          notes: payload.notes,
          longitude: payload.lng,
          latitude: payload.lat,
          isDefault: payload.isDefault,
        });
        return mapAddress(data);
      },
      async () => {
        const db = getMockDb();
        if (payload.isDefault) {
          db.addresses = db.addresses.map((a) =>
            a.userId === _userId ? { ...a, isDefault: false } : a
          );
        }
        const created: Address = {
          ...payload,
          id: `addr-${Date.now()}`,
          userId: _userId,
        };
        db.addresses.push(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async deleteAddress(_userId: string, addressId: string): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.delete(`/users/me/addresses/${addressId}`);
      },
      async () => {
        const db = getMockDb();
        db.addresses = db.addresses.filter((a) => a.id !== addressId);
        saveMockDb(db);
      }
    );
  },

  async setDefaultAddress(_userId: string, addressId: string): Promise<Address[]> {
    return executeApiRequest(
      async () => {
        await apiClient.patch(`/users/me/addresses/${addressId}/default`);
        return usersApi.listAddresses(_userId);
      },
      async () => {
        const db = getMockDb();
        db.addresses = db.addresses.map((a) =>
          a.userId === _userId ? { ...a, isDefault: a.id === addressId } : a
        );
        saveMockDb(db);
        return db.addresses.filter((a) => a.userId === _userId);
      }
    );
  },

  async getFavorites(): Promise<{ medicineIds: string[]; pharmacyIds: string[] }> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<{
          medicineIds?: unknown[];
          pharmacyIds?: unknown[];
        }>("/users/me/favorites");
        return {
          medicineIds: (data?.medicineIds ?? []).map(extractId),
          pharmacyIds: (data?.pharmacyIds ?? []).map(extractId),
        };
      },
      async () => getMockDb().favorites
    );
  },

  async toggleFavoriteMedicine(medicineId: string): Promise<string[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<{
          medicineIds?: unknown[];
        }>(`/users/me/favorites/medicines/${medicineId}`);
        return (data?.medicineIds ?? []).map(extractId);
      },
      async () => {
        const db = getMockDb();
        const exists = db.favorites.medicineIds.includes(medicineId);
        db.favorites.medicineIds = exists
          ? db.favorites.medicineIds.filter((id) => id !== medicineId)
          : [...db.favorites.medicineIds, medicineId];
        saveMockDb(db);
        return db.favorites.medicineIds;
      }
    );
  },

  async toggleFavoritePharmacy(pharmacyId: string): Promise<string[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<{
          pharmacyIds?: unknown[];
        }>(`/users/me/favorites/pharmacies/${pharmacyId}`);
        return (data?.pharmacyIds ?? []).map(extractId);
      },
      async () => {
        const db = getMockDb();
        const exists = db.favorites.pharmacyIds.includes(pharmacyId);
        db.favorites.pharmacyIds = exists
          ? db.favorites.pharmacyIds.filter((id) => id !== pharmacyId)
          : [...db.favorites.pharmacyIds, pharmacyId];
        saveMockDb(db);
        return db.favorites.pharmacyIds;
      }
    );
  },
};
