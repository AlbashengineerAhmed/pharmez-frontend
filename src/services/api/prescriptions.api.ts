import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapPrescription } from "./mappers";
import type { Prescription } from "@/types";

export const prescriptionsApi = {
  async listPrescriptions(params?: {
    customerId?: string;
    pharmacyId?: string;
  }): Promise<Prescription[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/prescriptions", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapPrescription) : [];
      },
      async () => {
        const db = getMockDb();
        return db.prescriptions.filter((rx) => {
          const matchC = !params?.customerId || rx.customerId === params.customerId;
          const matchP = !params?.pharmacyId || rx.pharmacyId === params.pharmacyId;
          return matchC && matchP;
        });
      }
    );
  },

  async uploadPrescription(payload: {
    customerId: string;
    customerName: string;
    pharmacyId: string;
    file?: File;
    fileName: string;
    fileType: "image" | "pdf";
    fileSizeKb: number;
    previewUrl: string;
    notes?: string;
  }): Promise<Prescription> {
    return executeApiRequest(
      async () => {
        const formData = new FormData();
        formData.append("pharmacyId", payload.pharmacyId);
        if (payload.notes) formData.append("patientNotes", payload.notes);
        if (payload.file) {
          formData.append("file", payload.file, payload.fileName);
        } else {
          // Convert base64/dataURL fallback cleanly when invoked without File handle
          const res = await fetch(payload.previewUrl);
          const blob = await res.blob();
          formData.append("file", blob, payload.fileName);
        }
        const { data } = await apiClient.post<unknown>("/prescriptions", formData);
        return mapPrescription(data);
      },
      async () => {
        const db = getMockDb();
        const pharmacy =
          db.pharmacies.find((p) => p.id === payload.pharmacyId) ?? db.pharmacies[0];
        const created: Prescription = {
          id: `rx-${Date.now()}`,
          referenceCode: `RX-2026-${Math.floor(100 + Math.random() * 899)}`,
          customerId: payload.customerId,
          customerName: payload.customerName,
          pharmacyId: pharmacy.id,
          pharmacyName: pharmacy.name,
          pharmacyNameAr: pharmacy.nameAr,
          fileName: payload.fileName,
          fileType: payload.fileType,
          fileSizeKb: payload.fileSizeKb,
          previewUrl: payload.previewUrl,
          notes: payload.notes,
          status: "pending",
          createdAt: new Date().toISOString(),
        };
        db.prescriptions.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async getSignedUrl(prescriptionId: string): Promise<{ url: string; expiresInSeconds: number }> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<{ url: string; expiresInSeconds: number }>(
          `/prescriptions/${prescriptionId}/signed-url`
        );
        return data;
      },
      async () => ({ url: "#", expiresInSeconds: 180 })
    );
  },

  async reviewPrescription(
    prescriptionId: string,
    payload: {
      status: "approved" | "rejected" | "dispensed";
      pharmacistNotes?: string;
    }
  ): Promise<Prescription> {
    return executeApiRequest(
      async () => {
        const backendStatus =
          payload.status === "dispensed" ? "approved" : payload.status;
        const { data } = await apiClient.patch<unknown>(
          `/prescriptions/${prescriptionId}/review`,
          {
            status: backendStatus,
            reviewNotes: payload.pharmacistNotes,
          }
        );
        return mapPrescription(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.prescriptions.findIndex((r) => r.id === prescriptionId);
        if (idx < 0) throw { statusCode: 404, message: "Prescription not found" };
        db.prescriptions[idx] = {
          ...db.prescriptions[idx],
          status: payload.status,
          pharmacistNotes: payload.pharmacistNotes,
          reviewedAt: new Date().toISOString(),
        };
        saveMockDb(db);
        return db.prescriptions[idx];
      }
    );
  },
};
