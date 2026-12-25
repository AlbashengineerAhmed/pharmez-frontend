import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapInventoryItem, mapInventoryMovement } from "./mappers";
import type { InventoryBatch, InventoryItem, InventoryMovement } from "@/types";
import { daysUntil } from "@/utils/date";

export const inventoryApi = {
  async listInventory(pharmacyId: string): Promise<InventoryItem[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>(
          `/pharmacies/${pharmacyId}/inventory`,
          { params: { limit: 100 } }
        );
        return Array.isArray(data) ? data.map(mapInventoryItem) : [];
      },
      async () => getMockDb().inventory.filter((item) => item.pharmacyId === pharmacyId)
    );
  },

  async listLowStock(pharmacyId: string): Promise<InventoryItem[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>(
          `/pharmacies/${pharmacyId}/inventory/low-stock`
        );
        return Array.isArray(data) ? data.map(mapInventoryItem) : [];
      },
      async () => {
        const items = getMockDb().inventory.filter((item) => item.pharmacyId === pharmacyId);
        return items.filter((item) => item.availableQuantity <= item.lowStockThreshold);
      }
    );
  },

  async listExpiring(pharmacyId: string, withinDays = 60): Promise<InventoryItem[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>(
          `/pharmacies/${pharmacyId}/inventory/expiring`,
          { params: { days: withinDays } }
        );
        return Array.isArray(data) ? data.map(mapInventoryItem) : [];
      },
      async () => {
        const items = getMockDb().inventory.filter((item) => item.pharmacyId === pharmacyId);
        return items.filter((item) => daysUntil(item.nearestExpiryDate) <= withinDays);
      }
    );
  },

  async addMedicineToInventory(
    pharmacyId: string,
    payload: {
      medicineId: string;
      sellingPrice: number;
      quantity: number;
      batchNumber: string;
      expiryDate: string;
      costPrice: number;
      lowStockThreshold?: number;
    }
  ): Promise<InventoryItem> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>(
          `/pharmacies/${pharmacyId}/inventory`,
          {
            medicineId: payload.medicineId,
            sellingPrice: payload.sellingPrice,
            quantity: payload.quantity,
            lowStockThreshold: payload.lowStockThreshold ?? 10,
            batchNumber: payload.batchNumber,
            expiryDate: payload.expiryDate,
          }
        );
        return mapInventoryItem(data);
      },
      async () => {
        const db = getMockDb();
        const med = db.medicines.find((m) => m.id === payload.medicineId);
        if (!med) throw { statusCode: 404, message: "Medicine not found in master catalog" };

        const batch: InventoryBatch = {
          id: `bat-${Date.now()}`,
          batchNumber: payload.batchNumber,
          quantity: payload.quantity,
          expiryDate: payload.expiryDate,
          receivedAt: new Date().toISOString(),
          costPrice: payload.costPrice,
        };

        const existingIdx = db.inventory.findIndex(
          (i) => i.pharmacyId === pharmacyId && i.medicineId === payload.medicineId
        );

        let result: InventoryItem;
        if (existingIdx >= 0) {
          const existing = db.inventory[existingIdx];
          result = {
            ...existing,
            sellingPrice: payload.sellingPrice,
            availableQuantity: existing.availableQuantity + payload.quantity,
            batches: [...existing.batches, batch],
            updatedAt: new Date().toISOString(),
          };
          db.inventory[existingIdx] = result;
        } else {
          result = {
            id: `inv-${Date.now()}`,
            pharmacyId,
            medicineId: med.id,
            medicineSlug: med.slug,
            medicineName: med.name,
            medicineNameAr: med.nameAr,
            sku: med.sku,
            categoryName: med.categoryName,
            requiresPrescription: med.requiresPrescription,
            sellingPrice: payload.sellingPrice,
            availableQuantity: payload.quantity,
            lowStockThreshold: payload.lowStockThreshold ?? 12,
            nearestExpiryDate: payload.expiryDate,
            batches: [batch],
            updatedAt: new Date().toISOString(),
          };
          db.inventory.unshift(result);
        }

        db.inventoryMovements.unshift({
          id: `mov-${Date.now()}`,
          pharmacyId,
          medicineId: med.id,
          medicineName: med.name,
          batchNumber: payload.batchNumber,
          type: "restock",
          quantityDelta: payload.quantity,
          reason: "Added stock from pharmacy catalog",
          performedBy: "Pharmacy Manager",
          createdAt: new Date().toISOString(),
        });

        saveMockDb(db);
        return result;
      }
    );
  },

  async updateInventoryItem(
    pharmacyId: string,
    inventoryId: string,
    payload: {
      sellingPrice?: number;
      availableQuantity?: number;
      currentQuantity?: number;
      reason?: string;
    }
  ): Promise<InventoryItem> {
    return executeApiRequest(
      async () => {
        let lastDoc: unknown = null;
        if (payload.sellingPrice !== undefined) {
          const { data } = await apiClient.patch<unknown>(
            `/pharmacies/${pharmacyId}/inventory/${inventoryId}`,
            { sellingPrice: payload.sellingPrice }
          );
          lastDoc = data;
        }
        if (payload.availableQuantity !== undefined) {
          const list = await inventoryApi.listInventory(pharmacyId);
          const current = list.find((i) => i.id === inventoryId);
          const prevQty = payload.currentQuantity ?? current?.availableQuantity ?? 0;
          const delta = payload.availableQuantity - prevQty;
          if (delta !== 0) {
            const { data } = await apiClient.post<unknown>(
              `/pharmacies/${pharmacyId}/inventory/${inventoryId}/adjust`,
              {
                delta,
                reason: payload.reason || "Manual stock adjustment",
              }
            );
            lastDoc = data;
          }
        }
        if (!lastDoc) {
          const list = await inventoryApi.listInventory(pharmacyId);
          const found = list.find((i) => i.id === inventoryId);
          if (!found) throw { statusCode: 404, message: "Inventory item not found" };
          return found;
        }
        return mapInventoryItem(lastDoc);
      },
      async () => {
        const db = getMockDb();
        const idx = db.inventory.findIndex((i) => i.id === inventoryId);
        if (idx < 0) throw { statusCode: 404, message: "Inventory item not found" };
        const prev = db.inventory[idx];
        const nextQty = payload.availableQuantity ?? prev.availableQuantity;
        const delta = nextQty - prev.availableQuantity;

        db.inventory[idx] = {
          ...prev,
          sellingPrice: payload.sellingPrice ?? prev.sellingPrice,
          availableQuantity: nextQty,
          updatedAt: new Date().toISOString(),
        };

        if (delta !== 0) {
          db.inventoryMovements.unshift({
            id: `mov-${Date.now()}`,
            pharmacyId,
            medicineId: prev.medicineId,
            medicineName: prev.medicineName,
            batchNumber: prev.batches[0]?.batchNumber ?? "MANUAL",
            type: delta > 0 ? "restock" : "adjustment",
            quantityDelta: delta,
            reason: payload.reason ?? "Manual stock adjustment",
            performedBy: "Pharmacy Manager",
            createdAt: new Date().toISOString(),
          });
        }

        saveMockDb(db);
        return db.inventory[idx];
      }
    );
  },

  async listMovements(pharmacyId: string): Promise<InventoryMovement[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>(
          `/pharmacies/${pharmacyId}/inventory/movements`,
          { params: { limit: 100 } }
        );
        return Array.isArray(data) ? data.map(mapInventoryMovement) : [];
      },
      async () =>
        getMockDb().inventoryMovements.filter((m) => m.pharmacyId === pharmacyId)
    );
  },
};
