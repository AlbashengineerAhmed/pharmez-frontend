import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { extractId, mapDeliveryAgent } from "./mappers";
import type { DeliveryAgent } from "@/types";

export interface DeliveryTaskSummary {
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  pickupAddress: string;
  dropoffAddress: string;
}

export const deliveryApi = {
  async listDeliveryAgents(): Promise<DeliveryAgent[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/delivery/agents", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapDeliveryAgent) : [];
      },
      async () => getMockDb().deliveryAgents
    );
  },

  async listDeliveryAgentsRaw(): Promise<{ userId: string; id: string; name: string }[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<
          { _id?: unknown; userId?: { _id?: unknown; name?: string } | unknown }[]
        >("/delivery/agents", { params: { limit: 100 } });
        return (Array.isArray(data) ? data : []).map((row) => ({
          id: extractId(row),
          userId: extractId(row.userId),
          name:
            row.userId && typeof row.userId === "object" && "name" in row.userId
              ? String((row.userId as { name?: string }).name ?? "Courier")
              : "Courier",
        }));
      },
      async () =>
        getMockDb().deliveryAgents.map((a) => ({
          id: a.id,
          userId: a.id,
          name: a.name,
        }))
    );
  },

  async getMyAgentProfile(agentId: string): Promise<DeliveryAgent> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown>("/delivery/agents/me");
        return mapDeliveryAgent(data);
      },
      async () => {
        const db = getMockDb();
        return (
          db.deliveryAgents.find((a) => a.id === agentId) ?? db.deliveryAgents[0]
        );
      }
    );
  },

  async toggleAvailability(
    agentId: string,
    nextAvailable?: boolean
  ): Promise<DeliveryAgent> {
    return executeApiRequest(
      async () => {
        let isAvailable = nextAvailable;
        if (isAvailable === undefined) {
          const me = await deliveryApi.getMyAgentProfile(agentId);
          isAvailable = !me.isAvailable;
        }
        const { data } = await apiClient.patch<unknown>(
          "/delivery/agents/me/availability",
          { isAvailable }
        );
        return mapDeliveryAgent(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.deliveryAgents.findIndex((a) => a.id === agentId);
        if (idx < 0) throw { statusCode: 404, message: "Agent not found" };
        db.deliveryAgents[idx] = {
          ...db.deliveryAgents[idx],
          isAvailable: !db.deliveryAgents[idx].isAvailable,
        };
        saveMockDb(db);
        return db.deliveryAgents[idx];
      }
    );
  },

  async updateAgentStatus(
    agentId: string,
    status: DeliveryAgent["status"]
  ): Promise<DeliveryAgent> {
    return executeApiRequest(
      async () => {
        const backendStatus = status === "pending" ? "offline" : status;
        const { data } = await apiClient.patch<unknown>(
          `/delivery/agents/${agentId}/status`,
          { status: backendStatus }
        );
        return mapDeliveryAgent(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.deliveryAgents.findIndex((a) => a.id === agentId);
        if (idx < 0) throw { statusCode: 404, message: "Agent not found" };
        db.deliveryAgents[idx] = { ...db.deliveryAgents[idx], status };
        saveMockDb(db);
        return db.deliveryAgents[idx];
      }
    );
  },

  async listTasks(historyOnly = false): Promise<DeliveryTaskSummary[]> {
    return executeApiRequest(
      async () => {
        const query: Record<string, unknown> = { limit: 100 };
        if (historyOnly) query.historyOnly = true;
        const { data } = await apiClient.get<
          {
            _id?: unknown;
            orderId?: { _id?: unknown; orderNumber?: string } | unknown;
            status?: string;
            pickupAddress?: string;
            dropoffAddress?: string;
          }[]
        >("/delivery/tasks", {
          params: query,
        });
        return (Array.isArray(data) ? data : []).map((t) => ({
          id: extractId(t),
          orderId: extractId(t.orderId),
          orderNumber:
            t.orderId && typeof t.orderId === "object" && "orderNumber" in t.orderId
              ? String((t.orderId as { orderNumber?: string }).orderNumber ?? "")
              : "",
          status: String(t.status ?? "assigned"),
          pickupAddress: String(t.pickupAddress ?? ""),
          dropoffAddress: String(t.dropoffAddress ?? ""),
        }));
      },
      async () => []
    );
  },

  async assignTask(orderId: string, deliveryAgentUserId: string): Promise<void> {
    return executeApiRequest(
      async () => {
        await apiClient.post("/delivery/tasks", {
          orderId,
          deliveryAgentId: deliveryAgentUserId,
        });
      },
      async () => {}
    );
  },

  async acceptTaskByOrder(orderId: string): Promise<void> {
    return executeApiRequest(
      async () => {
        const tasks = await deliveryApi.listTasks(false);
        const task = tasks.find((t) => t.orderId === orderId);
        if (!task) throw { statusCode: 404, message: "Assigned delivery task not found" };
        await apiClient.patch(`/delivery/tasks/${task.id}/accept`);
      },
      async () => {}
    );
  },

  async pickupTaskByOrder(orderId: string): Promise<void> {
    return executeApiRequest(
      async () => {
        const tasks = await deliveryApi.listTasks(false);
        const task = tasks.find((t) => t.orderId === orderId);
        if (!task) throw { statusCode: 404, message: "Assigned delivery task not found" };
        if (task.status === "assigned") {
          await apiClient.patch(`/delivery/tasks/${task.id}/accept`);
        }
        await apiClient.patch(`/delivery/tasks/${task.id}/pickup`);
      },
      async () => {}
    );
  },

  async deliverTaskByOrder(orderId: string, proofNotes?: string): Promise<void> {
    return executeApiRequest(
      async () => {
        const tasks = await deliveryApi.listTasks(false);
        const task = tasks.find((t) => t.orderId === orderId);
        if (!task) throw { statusCode: 404, message: "Assigned delivery task not found" };
        await apiClient.patch(`/delivery/tasks/${task.id}/deliver`, {
          proofNotes,
        });
      },
      async () => {}
    );
  },

  async failTaskByOrder(orderId: string, reason: string): Promise<void> {
    return executeApiRequest(
      async () => {
        const tasks = await deliveryApi.listTasks(false);
        const task = tasks.find((t) => t.orderId === orderId);
        if (!task) throw { statusCode: 404, message: "Assigned delivery task not found" };
        await apiClient.patch(`/delivery/tasks/${task.id}/fail`, {
          reason,
        });
      },
      async () => {}
    );
  },
};
