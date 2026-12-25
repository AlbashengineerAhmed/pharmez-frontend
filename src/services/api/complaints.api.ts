import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapComplaint } from "./mappers";
import type { Complaint } from "@/types";

export const complaintsApi = {
  async listComplaints(customerId?: string): Promise<Complaint[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/complaints", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapComplaint) : [];
      },
      async () => {
        const db = getMockDb();
        return customerId
          ? db.complaints.filter((c) => c.customerId === customerId)
          : db.complaints;
      }
    );
  },

  async createComplaint(
    payload: Omit<Complaint, "id" | "referenceCode" | "status" | "createdAt">
  ): Promise<Complaint> {
    return executeApiRequest(
      async () => {
        const dto: Record<string, unknown> = {
          pharmacyId: payload.pharmacyId,
          subject: payload.subject,
          description: payload.description,
          severity: payload.severity,
        };
        if (payload.orderNumber && /^[a-f0-9]{24}$/i.test(payload.orderNumber)) {
          dto.orderId = payload.orderNumber;
        }
        const { data } = await apiClient.post<unknown>("/complaints", dto);
        return mapComplaint(data);
      },
      async () => {
        const db = getMockDb();
        const created: Complaint = {
          ...payload,
          id: `cmp-${Date.now()}`,
          referenceCode: `CMP-2026-${Math.floor(100 + Math.random() * 899)}`,
          status: "open",
          createdAt: new Date().toISOString(),
        };
        db.complaints.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async updateComplaintStatus(
    id: string,
    status: Complaint["status"],
    resolutionNote?: string
  ): Promise<Complaint> {
    return executeApiRequest(
      async () => {
        const backendStatus = status === "escalated" ? "investigating" : status;
        const { data } = await apiClient.patch<unknown>(
          `/complaints/${id}/status`,
          { status: backendStatus, resolutionNote }
        );
        return mapComplaint(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.complaints.findIndex((c) => c.id === id);
        if (idx < 0) throw { statusCode: 404, message: "Complaint not found" };
        db.complaints[idx] = { ...db.complaints[idx], status, resolutionNote };
        saveMockDb(db);
        return db.complaints[idx];
      }
    );
  },
};
