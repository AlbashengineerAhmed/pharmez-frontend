import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import {
  extractId,
  mapAuditLog,
  mapFrontendRoleToBackend,
  mapMedicalTest,
  mapPlatformSettings,
  mapPrivilegesToMatrix,
  mapRole,
  mapServiceArea,
} from "./mappers";
import type {
  AuditLogEntry,
  MedicalTest,
  PlatformSettings,
  PrivilegeEntry,
  RoleDefinition,
  ServiceArea,
} from "@/types";

export const adminApi = {
  async listMedicalTests(): Promise<MedicalTest[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/tests", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapMedicalTest) : [];
      },
      async () => getMockDb().medicalTests
    );
  },

  async createMedicalTest(payload: Omit<MedicalTest, "id">): Promise<MedicalTest> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/tests", {
          name: payload.name,
          nameAr: payload.nameAr,
          category: payload.category,
          sampleType: payload.homeSampleAvailable ? "Home Sample / Blood" : "Lab Visit",
          preparationNotes: payload.preparationNotes,
          price: payload.price,
          turnaroundHours: payload.turnaroundHours,
        });
        return mapMedicalTest(data);
      },
      async () => {
        const db = getMockDb();
        const created: MedicalTest = { ...payload, id: `tst-${Date.now()}` };
        db.medicalTests.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async toggleMedicalTest(id: string, currentActive?: boolean): Promise<MedicalTest> {
    return executeApiRequest(
      async () => {
        const tests = await adminApi.listMedicalTests();
        const found = tests.find((t) => t.id === id);
        const nextActive = currentActive !== undefined ? !currentActive : !(found?.isActive ?? true);
        const { data } = await apiClient.patch<unknown>(`/tests/${id}`, {
          isActive: nextActive,
        });
        return mapMedicalTest(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.medicalTests.findIndex((t) => t.id === id);
        if (idx < 0) throw { statusCode: 404, message: "Test not found" };
        db.medicalTests[idx] = {
          ...db.medicalTests[idx],
          isActive: !db.medicalTests[idx].isActive,
        };
        saveMockDb(db);
        return db.medicalTests[idx];
      }
    );
  },

  async listRoles(): Promise<RoleDefinition[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/roles", {
          params: { limit: 50 },
        });
        return Array.isArray(data) ? data.map(mapRole) : [];
      },
      async () => getMockDb().roles
    );
  },

  async createRole(
    payload: Omit<RoleDefinition, "id" | "usersCount" | "isSystem">
  ): Promise<RoleDefinition> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/roles", {
          name: payload.name,
          slug: payload.slug,
          description: payload.description,
          privilegeIds: [],
        });
        return mapRole(data);
      },
      async () => {
        const db = getMockDb();
        const created: RoleDefinition = {
          ...payload,
          id: `rol-${Date.now()}`,
          usersCount: 0,
          isSystem: false,
        };
        db.roles.push(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async listPrivileges(): Promise<PrivilegeEntry[]> {
    return executeApiRequest(
      async () => {
        const [{ data: rolesRaw }, { data: privsRaw }] = await Promise.all([
          apiClient.get<unknown[]>("/roles", { params: { limit: 50 } }),
          apiClient.get<unknown[]>("/privileges", { params: { limit: 100 } }),
        ]);
        return mapPrivilegesToMatrix(
          Array.isArray(rolesRaw) ? rolesRaw : [],
          Array.isArray(privsRaw) ? privsRaw : []
        );
      },
      async () => getMockDb().privileges
    );
  },

  async updatePrivilege(
    privilegeId: string,
    roleSlug: string,
    enabled: boolean
  ): Promise<PrivilegeEntry[]> {
    return executeApiRequest(
      async () => {
        const backendSlug = mapFrontendRoleToBackend(roleSlug);
        const { data: rolesRaw } = await apiClient.get<
          { _id?: unknown; id?: unknown; slug?: string; privilegeIds?: unknown[] }[]
        >("/roles", { params: { limit: 50 } });

        const targetRole = (Array.isArray(rolesRaw) ? rolesRaw : []).find(
          (r) =>
            r.slug === backendSlug ||
            (roleSlug === "admin" && (r.slug === "admin" || r.slug === "super_admin"))
        );

        if (targetRole) {
          const roleId = extractId(targetRole);
          const currentPrivIds = (targetRole.privilegeIds ?? []).map(extractId);
          const nextPrivIds = enabled
            ? Array.from(new Set([...currentPrivIds, privilegeId]))
            : currentPrivIds.filter((id) => id !== privilegeId);
          await apiClient.patch(`/roles/${roleId}/privileges`, {
            privilegeIds: nextPrivIds,
          });
        }

        return adminApi.listPrivileges();
      },
      async () => {
        const db = getMockDb();
        db.privileges = db.privileges.map((p) =>
          p.id === privilegeId
            ? { ...p, roles: { ...p.roles, [roleSlug]: enabled } }
            : p
        );
        saveMockDb(db);
        return db.privileges;
      }
    );
  },

  async listServiceAreas(): Promise<ServiceArea[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<{ serviceAreas?: unknown[] }>("/settings");
        return Array.isArray(data?.serviceAreas)
          ? data.serviceAreas.map((a, idx) => mapServiceArea(a, idx))
          : [];
      },
      async () => getMockDb().serviceAreas
    );
  },

  async createServiceArea(payload: Omit<ServiceArea, "id">): Promise<ServiceArea> {
    return executeApiRequest(
      async () => {
        const { data: current } = await apiClient.get<{
          serviceAreas?: {
            governorate: string;
            city: string;
            deliveryFee: number;
            isActive: boolean;
          }[];
        }>("/settings");
        const existing = Array.isArray(current?.serviceAreas)
          ? current.serviceAreas.map((a) => ({
              governorate: a.governorate,
              city: a.city,
              deliveryFee: a.deliveryFee,
              isActive: a.isActive ?? true,
            }))
          : [];
        const newArea = {
          governorate: payload.governorate,
          city: payload.city,
          deliveryFee: payload.baseDeliveryFee,
          isActive: payload.isActive,
        };
        await apiClient.patch("/settings", {
          serviceAreas: [newArea, ...existing],
        });
        return mapServiceArea(newArea, 0);
      },
      async () => {
        const db = getMockDb();
        const created: ServiceArea = { ...payload, id: `sa-${Date.now()}` };
        db.serviceAreas.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async toggleServiceArea(id: string): Promise<ServiceArea> {
    return executeApiRequest(
      async () => {
        const areas = await adminApi.listServiceAreas();
        const nextList = areas.map((a) =>
          a.id === id ? { ...a, isActive: !a.isActive } : a
        );
        await apiClient.patch("/settings", {
          serviceAreas: nextList.map((a) => ({
            governorate: a.governorate,
            city: a.city,
            deliveryFee: a.baseDeliveryFee,
            isActive: a.isActive,
          })),
        });
        const toggled = nextList.find((a) => a.id === id) ?? nextList[0];
        return toggled;
      },
      async () => {
        const db = getMockDb();
        const idx = db.serviceAreas.findIndex((s) => s.id === id);
        if (idx < 0) throw { statusCode: 404, message: "Service area not found" };
        db.serviceAreas[idx] = {
          ...db.serviceAreas[idx],
          isActive: !db.serviceAreas[idx].isActive,
        };
        saveMockDb(db);
        return db.serviceAreas[idx];
      }
    );
  },

  async getPublicSettings(): Promise<PlatformSettings> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>("/settings/public");
        return mapPlatformSettings(data);
      },
      async () => getMockDb().settings
    );
  },

  async getSettings(): Promise<PlatformSettings> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>("/settings");
        return mapPlatformSettings(data);
      },
      async () => getMockDb().settings
    );
  },

  async updateSettings(payload: Partial<PlatformSettings>): Promise<PlatformSettings> {
    return executeApiRequest(
      async () => {
        const dto: Record<string, unknown> = {};
        if (payload.platformName !== undefined) dto.platformName = payload.platformName;
        if (payload.defaultCurrency !== undefined) dto.defaultCurrency = payload.defaultCurrency;
        if (payload.defaultDeliveryFee !== undefined) {
          dto.defaultDeliveryFee = payload.defaultDeliveryFee;
        }
        if (payload.codGlobalEnabled !== undefined) {
          dto.codGlobalEnabled = payload.codGlobalEnabled;
        }
        if (payload.prescriptionReviewSlaMinutes !== undefined) {
          dto.reservationTimeoutMinutes = payload.prescriptionReviewSlaMinutes;
        }
        const { data } = await apiClient.patch<unknown>("/settings", dto);
        return mapPlatformSettings(data);
      },
      async () => {
        const db = getMockDb();
        db.settings = { ...db.settings, ...payload };
        db.auditLogs.unshift({
          id: `aud-${Date.now()}`,
          actorName: "Tarek El-Gamal",
          actorRole: "admin",
          action: "UPDATE_SETTINGS",
          entityType: "PlatformSettings",
          entityId: "global",
          summary: "Updated platform delivery fee & commission configuration",
          ipAddress: "41.44.112.19",
          createdAt: new Date().toISOString(),
        });
        saveMockDb(db);
        return db.settings;
      }
    );
  },

  async listAuditLogs(): Promise<AuditLogEntry[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/audit-logs", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapAuditLog) : [];
      },
      async () => getMockDb().auditLogs
    );
  },
};
