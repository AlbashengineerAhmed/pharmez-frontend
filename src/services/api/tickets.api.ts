import { apiClient, executeApiRequest } from "../api-client";
import { getMockDb, saveMockDb } from "../mock/mock-db";
import { mapTicket } from "./mappers";
import type { SupportTicket } from "@/types";

export const ticketsApi = {
  async listTickets(userId?: string): Promise<SupportTicket[]> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.get<unknown[]>("/tickets", {
          params: { limit: 100 },
        });
        return Array.isArray(data) ? data.map(mapTicket) : [];
      },
      async () => {
        const db = getMockDb();
        return userId ? db.tickets.filter((t) => t.userId === userId) : db.tickets;
      }
    );
  },

  async createTicket(
    payload: Omit<
      SupportTicket,
      "id" | "ticketNumber" | "status" | "replies" | "createdAt"
    >
  ): Promise<SupportTicket> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>("/tickets", {
          category: payload.category,
          priority: payload.priority,
          subject: payload.subject,
          description: payload.description,
        });
        return mapTicket(data);
      },
      async () => {
        const db = getMockDb();
        const created: SupportTicket = {
          ...payload,
          id: `tkt-${Date.now()}`,
          ticketNumber: `TKT-${Math.floor(5000 + Math.random() * 4900)}`,
          status: "open",
          replies: [],
          createdAt: new Date().toISOString(),
        };
        db.tickets.unshift(created);
        saveMockDb(db);
        return created;
      }
    );
  },

  async replyToTicket(
    id: string,
    payload: {
      author: string;
      role: string;
      message: string;
      status?: SupportTicket["status"];
    }
  ): Promise<SupportTicket> {
    return executeApiRequest(
      async () => {
        const { data } = await apiClient.post<unknown>(`/tickets/${id}/replies`, {
          message: payload.message,
        });
        if (payload.status) {
          const { data: updated } = await apiClient.patch<unknown>(`/tickets/${id}`, {
            status: payload.status,
          });
          return mapTicket(updated);
        }
        return mapTicket(data);
      },
      async () => {
        const db = getMockDb();
        const idx = db.tickets.findIndex((t) => t.id === id);
        if (idx < 0) throw { statusCode: 404, message: "Ticket not found" };
        db.tickets[idx] = {
          ...db.tickets[idx],
          status: payload.status ?? db.tickets[idx].status,
          replies: [
            ...db.tickets[idx].replies,
            {
              author: payload.author,
              role: payload.role,
              message: payload.message,
              createdAt: new Date().toISOString(),
            },
          ],
        };
        saveMockDb(db);
        return db.tickets[idx];
      }
    );
  },
};
