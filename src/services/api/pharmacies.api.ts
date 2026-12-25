import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import {
  mapPharmacy,
  mapPharmacyApplication,
  mapPharmacyStaff,
} from "./mappers";
import type {
  Pharmacy,
  PharmacyApplication,
  PharmacyStaffMember,
} from "@/types";

export const pharmaciesApi = {
  async listPharmacies(params?: {
    search?: string;
    governorate?: string;
    openOnly?: boolean;
    adminView?: boolean;
  }): Promise<Pharmacy[]> {
    return executeApiRequest(
      async () => {
        const endpoint = params?.adminView ? "/pharmacies/admin/all" : "/pharmacies";
        const query: Record<string, unknown> = { limit: 100 };
        if (params?.search) query.search = params.search;
        if (params?.governorate && params.governorate !== "all") {
          query.governorate = params.governorate;
        }
        const { data } = await apiClient.get<unknown[]>(endpoint, { params: query });
        const mapped = Array.isArray(data) ? data.map(mapPharmacy) : [];
        return params?.openOnly ? mapped.filter((p) => p.isOpen) : mapped;
      },
      async () => {
        const db = getMockDb();
        return db.pharmacies.filter((ph) => {
          const matchSearch =
            !params?.search ||
            ph.name.toLowerCase().includes(params.search.toLowerCase()) ||
            ph.nameAr.includes(params.search) ||
            ph.city.toLowerCase().includes(params.search.toLowerCase());
          const matchGov =
            !params?.governorate ||
            params.governorate === "all" ||
            ph.governorate.toLowerCase() === params.governorate.toLowerCase();
          const matchOpen = !params?.openOnly || ph.isOpen;
          return matchSearch && matchGov && matchOpen;
        });
      }
    );
  },

  async getPharmacyBySlug(slug: string): Promise<Pharmacy> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>(`/pharmacies/${slug}`);
        return mapPharmacy(data);
      },
      async () => {
        const db = getMockDb();
        const found = db.pharmacies.find((p) => p.slug === slug || p.id === slug);
        if (!found) throw { statusCode: 404, message: "Pharmacy not found" };
        return found;
      }
    );
  },

  async getMyPharmacy(): Promise<Pharmacy> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>("/pharmacies/me");
        return mapPharmacy(data);
      },
      async () => getMockDb().pharmacies[0]
    );
  },

  async updatePharmacyProfile(
    pharmacyId: string,
    payload: Partial<Pharmacy>
  ): Promise<Pharmacy> {
    return executeApiRequest(
      async () => {
        if (payload.status !== undefined) {
          const { data } = await apiClient.patch<unknown>(
            `/pharmacies/${pharmacyId}/status`,
            { isActive: payload.status === "active" }
          );
          return mapPharmacy(data);
        }

        const dto: Record<string, unknown> = {};
        if (payload.name !== undefined) dto.name = payload.name;
        if (payload.nameAr !== undefined) dto.nameAr = payload.nameAr;
        if (payload.description !== undefined) dto.description = payload.description;
        if (payload.descriptionAr !== undefined) dto.descriptionAr = payload.descriptionAr;
        if (payload.logoUrl !== undefined) dto.logoUrl = payload.logoUrl;
        if (payload.phone !== undefined) dto.phone = payload.phone;
        if (payload.address !== undefined) dto.address = payload.address;
        if (payload.city !== undefined) dto.city = payload.city;
        if (payload.governorate !== undefined) dto.governorate = payload.governorate;
        if (payload.isOpen !== undefined) dto.isOpen = payload.isOpen;
        if (payload.codEnabled !== undefined) dto.codEnabled = payload.codEnabled;
        if (payload.deliveryFee !== undefined) dto.deliveryFee = payload.deliveryFee;
        if (payload.deliveryTimeMinutes !== undefined) {
          dto.deliveryTimeMinutes = payload.deliveryTimeMinutes;
        }
        if (payload.workingHours !== undefined) {
          dto.workingHours = payload.workingHours.map((w) => ({
            day: w.day.charAt(0).toUpperCase() + w.day.slice(1),
            openTime: w.open,
            closeTime: w.close,
            isClosed: w.isClosed,
          }));
        }

        const { data } = await apiClient.patch<unknown>(
          `/pharmacies/${pharmacyId}`,
          dto
        );
        return mapPharmacy(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.pharmacies.findIndex((p) => p.id === pharmacyId);
        if (idx < 0) throw { statusCode: 404, message: "Pharmacy not found" };
        db.pharmacies[idx] = { ...db.pharmacies[idx], ...payload };
        saveMockDb(db);
        return db.pharmacies[idx];
      }
    );
  },

  async listStaff(pharmacyId: string): Promise<PharmacyStaffMember[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>(
          `/pharmacies/${pharmacyId}/staff`
        );
        return Array.isArray(data) ? data.map(mapPharmacyStaff) : [];
      },
      async () => {
        const db = getMockDb();
        return db.staff.filter((s) => s.pharmacyId === pharmacyId);
      }
    );
  },

  async inviteStaff(
    pharmacyId: string,
    payload: Omit<PharmacyStaffMember, "id" | "pharmacyId" | "status" | "joinedAt">
  ): Promise<PharmacyStaffMember> {
    return executeApiRequest(
      async () => {
        const staffRole =
          payload.roleTitle === "Pharmacist" || payload.roleTitle === "Senior Pharmacist"
            ? "pharmacist"
            : "assistant";
        const { data } = await apiClient.post<unknown>(
          `/pharmacies/${pharmacyId}/staff`,
          {
            email: payload.email,
            name: payload.name,
            phone: payload.phone,
            staffRole,
            permissions: payload.permissions,
          }
        );
        return mapPharmacyStaff(data);
      },
      async () => {
        const db = getMockDb();
        const member: PharmacyStaffMember = {
          ...payload,
          id: `stf-${Date.now()}`,
          pharmacyId,
          status: "invited",
          joinedAt: new Date().toISOString(),
        };
        db.staff.unshift(member);
        saveMockDb(db);
        return member;
      }
    );
  },

  async updateStaffPermissions(
    pharmacyId: string,
    staffId: string,
    permissions: string[]
  ): Promise<PharmacyStaffMember> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<unknown>(
          `/pharmacies/${pharmacyId}/staff/${staffId}`,
          { permissions }
        );
        return mapPharmacyStaff(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.staff.findIndex((s) => s.id === staffId);
        if (idx < 0) throw { statusCode: 404, message: "Staff member not found" };
        db.staff[idx] = { ...db.staff[idx], permissions };
        saveMockDb(db);
        return db.staff[idx];
      }
    );
  },

  async listApplications(): Promise<PharmacyApplication[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/pharmacy-requests", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapPharmacyApplication) : [];
      },
      async () => getMockDb().pharmacyApplications
    );
  },

  async submitApplication(payload: {
    pharmacyName: string;
    pharmacyNameAr?: string;
    licenseNumber: string;
    licenseDocumentKey: string;
    phone: string;
    address: string;
    city: string;
    governorate: string;
  }): Promise<PharmacyApplication> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/pharmacy-requests", payload);
        return mapPharmacyApplication(data);
      },
      async () => {
        const db = getMockDb();
        const created: PharmacyApplication = {
          id: `app-${Date.now()}`,
          pharmacyName: payload.pharmacyName,
          pharmacyNameAr: payload.pharmacyNameAr ?? payload.pharmacyName,
          ownerName: "Applicant",
          email: "applicant@pharmez.eg",
          phone: payload.phone,
          governorate: payload.governorate,
          city: payload.city,
          address: payload.address,
          licenseNumber: payload.licenseNumber,
          licenseFileName: payload.licenseDocumentKey,
          commercialRegisterFileName: "commercial-register.pdf",
          status: "pending",
          submittedAt: new Date().toISOString(),
        };
        db.pharmacyApplications.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async reviewApplication(
    applicationId: string,
    decision: "approved" | "rejected",
    reviewNotes?: string
  ): Promise<PharmacyApplication> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.patch<{
          request?: unknown;
        }>(`/pharmacy-requests/${applicationId}/review`, {
          decision,
          reviewNotes,
        });
        const target =
          data && typeof data === "object" && "request" in data && data.request
            ? data.request
            : data;
        return mapPharmacyApplication(target);
      },
      async () => {
        const db = getMockDb();
        const idx = db.pharmacyApplications.findIndex((a) => a.id === applicationId);
        if (idx < 0) throw { statusCode: 404, message: "Application not found" };
        db.pharmacyApplications[idx] = {
          ...db.pharmacyApplications[idx],
          status: decision,
          reviewNotes,
        };
        if (decision === "approved") {
          const app = db.pharmacyApplications[idx];
          db.pharmacies.unshift({
            id: `ph-${Date.now()}`,
            slug: app.pharmacyName.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            name: app.pharmacyName,
            nameAr: app.pharmacyNameAr,
            description: "Newly approved verified pharmacy partner.",
            descriptionAr: "صيدلية شريكة معتمدة حديثاً.",
            licenseNumber: app.licenseNumber,
            phone: app.phone,
            email: app.email,
            governorate: app.governorate,
            city: app.city,
            address: app.address,
            addressAr: app.address,
            distanceKm: 3.1,
            deliveryTimeMinutes: 35,
            deliveryFee: 30,
            minOrderAmount: 80,
            rating: 5.0,
            reviewsCount: 0,
            isOpen: true,
            isVerified: true,
            codEnabled: true,
            status: "active",
            workingHours: db.pharmacies[0].workingHours,
          });
        }
        saveMockDb(db);
        return db.pharmacyApplications[idx];
      }
    );
  },
};
