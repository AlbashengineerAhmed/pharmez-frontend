"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Send } from "lucide-react";
import { toast } from "sonner";
import {
  adminApi,
  chatsApi,
  complaintsApi,
  notificationsApi,
  prescriptionsApi,
  reviewsApi,
  ticketsApi,
} from "@/services/api";
import type { Complaint, MedicalTest, Review, SupportTicket, UserRole } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/utils/date";

export function AdminPrescriptionsView() {
  const t = useTranslations("adminPortal.moderation");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const { data: prescriptions = [], isLoading } = useQuery({
    queryKey: ["admin-prescriptions"],
    queryFn: () => prescriptionsApi.listPrescriptions(),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "approved" | "rejected" }) =>
      prescriptionsApi.reviewPrescription(id, {
        status,
        pharmacistNotes: t("prescriptionAuditNote", { status: tStatus(status) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-prescriptions"] });
      toast.success(t("prescriptionUpdated"));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("prescriptionsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("prescriptionsSubtitle")}</p>
      </div>
      <DataTable
        data={prescriptions}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        columns={[
          { key: "ref", header: t("colCode"), cell: (r) => <span className="font-bold">{r.referenceCode}</span> },
          { key: "cust", header: t("colPatient"), cell: (r) => r.customerName },
          {
            key: "pharm",
            header: t("colPharmacy"),
            cell: (r) => (locale === "ar" ? r.pharmacyNameAr : r.pharmacyName),
          },
          { key: "file", header: t("colFile"), cell: (r) => r.fileName },
          { key: "status", header: tCommon("status"), cell: (r) => <StatusBadge status={r.status} /> },
          {
            key: "act",
            header: t("colAudit"),
            cell: (r) => (
              <div className="flex gap-1.5">
                <Button size="sm" variant="soft" onClick={() => reviewMutation.mutate({ id: r.id, status: "approved" })}>
                  {t("approve")}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => reviewMutation.mutate({ id: r.id, status: "rejected" })}>
                  {t("flagReject")}
                </Button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function AdminTestsView() {
  const t = useTranslations("adminPortal.moderation");
  const tCommon = useTranslations("common");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(() => t("defaultTestCategory"));
  const [price, setPrice] = useState(250);
  const [turnaroundHours, setTurnaroundHours] = useState(24);

  const { data: tests = [], isLoading } = useQuery({
    queryKey: ["admin-tests"],
    queryFn: () => adminApi.listMedicalTests(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createMedicalTest({
        name,
        nameAr: name,
        category,
        price: Number(price),
        turnaroundHours: Number(turnaroundHours),
        homeSampleAvailable: true,
        preparationNotes: t("defaultPrepNotes"),
        isActive: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tests"] });
      setOpen(false);
      setName("");
      toast.success(t("testAdded"));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("testsTitle")}</h2>
          <p className="text-sm text-slate-500">{t("testsSubtitle")}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" />{t("addMedicalTest")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("createMedicalTest")}</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              <FormField label={t("testNameLabel")} required>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label={t("testCategoryLabel")}>
                <Input value={category} onChange={(e) => setCategory(e.target.value)} />
              </FormField>
              <div className="grid grid-cols-2 gap-3">
                <FormField label={t("testPriceLabel")}>
                  <Input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
                </FormField>
                <FormField label={t("testTurnaroundLabel")}>
                  <Input type="number" value={turnaroundHours} onChange={(e) => setTurnaroundHours(Number(e.target.value))} />
                </FormField>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{tCommon("cancel")}</Button>
              <Button disabled={!name.trim()} onClick={() => createMutation.mutate()}>{t("saveTest")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable<MedicalTest>
        data={tests}
        rowKey={(item) => item.id}
        isLoading={isLoading}
        columns={[
          {
            key: "name",
            header: t("colTest"),
            cell: (item) => (
              <span className="font-bold">{locale === "ar" ? item.nameAr : item.name}</span>
            ),
          },
          { key: "cat", header: t("colCategory"), cell: (item) => item.category },
          { key: "price", header: t("colPrice"), cell: (item) => <CurrencyDisplay amount={item.price} /> },
          {
            key: "eta",
            header: t("colTurnaround"),
            cell: (item) => t("hoursCount", { hours: item.turnaroundHours }),
          },
          {
            key: "active",
            header: t("colActive"),
            cell: (item) => (
              <Switch
                checked={item.isActive}
                onCheckedChange={() =>
                  adminApi
                    .toggleMedicalTest(item.id, item.isActive)
                    .then(() => queryClient.invalidateQueries({ queryKey: ["admin-tests"] }))
                    .catch((err: Error) => toast.error(err.message || t("testUpdateError")))
                }
              />
            ),
          },
        ]}
      />
    </div>
  );
}

export function AdminReviewsView() {
  const t = useTranslations("adminPortal.moderation");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const queryClient = useQueryClient();
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: () => reviewsApi.listReviews(),
  });

  const moderate = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Review["status"] }) =>
      reviewsApi.moderateReview(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast.success(t("reviewSaved"));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("reviewsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("reviewsSubtitle")}</p>
      </div>
      <DataTable
        data={reviews}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        columns={[
          { key: "target", header: t("colTarget"), cell: (r) => r.targetName },
          { key: "cust", header: t("colCustomer"), cell: (r) => r.customerName },
          { key: "rate", header: t("colRating"), cell: (r) => `${r.rating}/5` },
          { key: "comment", header: t("colComment"), cell: (r) => r.comment },
          { key: "status", header: tCommon("status"), cell: (r) => <StatusBadge status={r.status} /> },
          {
            key: "act",
            header: t("colModerate"),
            cell: (r) => (
              <Select
                value={r.status}
                onValueChange={(val) =>
                  moderate.mutate({ id: r.id, status: val as Review["status"] })
                }
              >
                <SelectTrigger className="h-9 w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">{tStatus("published")}</SelectItem>
                  <SelectItem value="flagged">{tStatus("flagged")}</SelectItem>
                  <SelectItem value="hidden">{tStatus("hidden")}</SelectItem>
                </SelectContent>
              </Select>
            ),
          },
        ]}
      />
    </div>
  );
}

export function AdminComplaintsView() {
  const t = useTranslations("adminPortal.moderation");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const queryClient = useQueryClient();
  const { data: complaints = [], isLoading } = useQuery({
    queryKey: ["admin-complaints"],
    queryFn: () => complaintsApi.listComplaints(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Complaint["status"] }) =>
      complaintsApi.updateComplaintStatus(id, status, t("complaintReviewNote")),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-complaints"] });
      toast.success(t("complaintUpdated"));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("complaintsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("complaintsSubtitle")}</p>
      </div>
      <DataTable
        data={complaints}
        rowKey={(c) => c.id}
        isLoading={isLoading}
        columns={[
          { key: "ref", header: t("colRef"), cell: (c) => <span className="font-bold">{c.referenceCode}</span> },
          { key: "cust", header: t("colCustomer"), cell: (c) => c.customerName },
          { key: "pharm", header: t("colPharmacy"), cell: (c) => c.pharmacyName },
          { key: "subj", header: t("colSubject"), cell: (c) => c.subject },
          { key: "status", header: tCommon("status"), cell: (c) => <StatusBadge status={c.status} /> },
          {
            key: "act",
            header: t("colUpdate"),
            cell: (c) => (
              <Select
                value={c.status}
                onValueChange={(val) =>
                  updateMutation.mutate({ id: c.id, status: val as Complaint["status"] })
                }
              >
                <SelectTrigger className="h-9 w-36"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="open">{tStatus("open")}</SelectItem>
                  <SelectItem value="investigating">{tStatus("investigating")}</SelectItem>
                  <SelectItem value="resolved">{tStatus("resolved")}</SelectItem>
                  <SelectItem value="escalated">{tStatus("escalated")}</SelectItem>
                </SelectContent>
              </Select>
            ),
          },
        ]}
      />
    </div>
  );
}

export function AdminTicketsView() {
  const t = useTranslations("adminPortal.moderation");
  const tCommon = useTranslations("common");
  const queryClient = useQueryClient();
  const [replyTarget, setReplyTarget] = useState<SupportTicket | null>(null);
  const [replyMsg, setReplyMsg] = useState("");

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["admin-tickets"],
    queryFn: () => ticketsApi.listTickets(),
  });

  const replyMutation = useMutation({
    mutationFn: () =>
      ticketsApi.replyToTicket(replyTarget!.id, {
        author: t("ticketReplyAuthor"),
        role: t("ticketReplyRole"),
        message: replyMsg,
        status: "resolved",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-tickets"] });
      setReplyTarget(null);
      setReplyMsg("");
      toast.success(t("ticketResolved"));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("ticketsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("ticketsSubtitle")}</p>
      </div>
      <DataTable
        data={tickets}
        rowKey={(ticket) => ticket.id}
        isLoading={isLoading}
        columns={[
          { key: "num", header: t("colTicket"), cell: (ticket) => <span className="font-bold">{ticket.ticketNumber}</span> },
          { key: "user", header: t("colUser"), cell: (ticket) => ticket.userName },
          { key: "subj", header: t("colSubject"), cell: (ticket) => ticket.subject },
          { key: "status", header: tCommon("status"), cell: (ticket) => <StatusBadge status={ticket.status} /> },
          {
            key: "act",
            header: t("colAction"),
            cell: (ticket) => (
              <Button size="sm" onClick={() => setReplyTarget(ticket)}>
                {t("reply")}
              </Button>
            ),
          },
        ]}
      />
      <Dialog open={Boolean(replyTarget)} onOpenChange={(o) => !o && setReplyTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t("replyToTicket", { ticketNumber: replyTarget?.ticketNumber ?? "" })}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-slate-600">{replyTarget?.description}</p>
          <Textarea
            value={replyMsg}
            onChange={(e) => setReplyMsg(e.target.value)}
            placeholder={t("replyPlaceholder")}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyTarget(null)}>{tCommon("cancel")}</Button>
            <Button disabled={!replyMsg.trim()} onClick={() => replyMutation.mutate()}>
              {t("sendAndResolve")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function AdminChatsView() {
  const t = useTranslations("adminPortal.moderation");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const { data: threads = [], isLoading } = useQuery({
    queryKey: ["admin-chats"],
    queryFn: () => chatsApi.listThreads(),
  });

  const flagMutation = useMutation({
    mutationFn: ({ id, currentFlag }: { id: string; currentFlag: boolean }) =>
      chatsApi.toggleFlagThread(id, currentFlag),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-chats"] });
      toast.success(t("chatFlagUpdated"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("chatFlagError"));
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("chatsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("chatsSubtitle")}</p>
      </div>
      <DataTable
        data={threads}
        rowKey={(thread) => thread.id}
        isLoading={isLoading}
        columns={[
          { key: "cust", header: t("colCustomer"), cell: (thread) => thread.customerName },
          {
            key: "pharm",
            header: t("colPharmacy"),
            cell: (thread) => (locale === "ar" ? thread.pharmacyNameAr : thread.pharmacyName),
          },
          { key: "last", header: t("colLatestMessage"), cell: (thread) => thread.lastMessage },
          {
            key: "flag",
            header: t("colFlagged"),
            cell: (thread) => (
              <StatusBadge
                status={thread.isFlagged ? "flagged" : "published"}
                labelOverride={thread.isFlagged ? t("flaggedLabel") : t("cleanLabel")}
              />
            ),
          },
          {
            key: "act",
            header: t("colAction"),
            cell: (thread) => (
              <Button
                size="sm"
                variant="outline"
                onClick={() => flagMutation.mutate({ id: thread.id, currentFlag: Boolean(thread.isFlagged) })}
              >
                {thread.isFlagged ? t("unflag") : t("flagThread")}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function AdminNotificationsView() {
  const t = useTranslations("adminPortal.moderation");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [targetRole, setTargetRole] = useState<UserRole | "all">("all");

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () => notificationsApi.listNotifications(),
  });

  const broadcast = useMutation({
    mutationFn: () =>
      notificationsApi.broadcastNotification({
        targetRole,
        title,
        titleAr: title,
        body,
        bodyAr: body,
        type: "system",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      setTitle("");
      setBody("");
      toast.success(t("broadcastSent"));
    },
  });

  const audienceLabelMap: Record<UserRole | "all", string> = {
    all: t("roleAll"),
    customer: t("roleCustomers"),
    pharmacy_owner: t("rolePharmacies"),
    pharmacy_staff: t("rolePharmacyStaff"),
    admin: t("roleAdmins"),
    delivery: t("roleDelivery"),
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("notificationsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("notificationsSubtitle")}</p>
      </div>

      <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-4">
        <Select value={targetRole} onValueChange={(v) => setTargetRole(v as UserRole | "all")}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("roleAll")}</SelectItem>
            <SelectItem value="customer">{t("roleCustomers")}</SelectItem>
            <SelectItem value="pharmacy_owner">{t("rolePharmacies")}</SelectItem>
            <SelectItem value="delivery">{t("roleDelivery")}</SelectItem>
          </SelectContent>
        </Select>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("headlinePlaceholder")} />
        <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder={t("messageBodyPlaceholder")} />
        <Button disabled={!title.trim() || !body.trim()} onClick={() => broadcast.mutate()}>
          <Send className="h-4 w-4" />
          {t("broadcast")}
        </Button>
      </div>

      <DataTable
        data={notifications}
        rowKey={(n) => n.id}
        isLoading={isLoading}
        columns={[
          {
            key: "title",
            header: t("colTitle"),
            cell: (n) => <span className="font-bold">{locale === "ar" ? n.titleAr : n.title}</span>,
          },
          {
            key: "body",
            header: t("colMessage"),
            cell: (n) => (locale === "ar" ? n.bodyAr : n.body),
          },
          {
            key: "role",
            header: t("colAudience"),
            cell: (n) => audienceLabelMap[n.targetRole ?? "all"] ?? n.targetRole ?? t("roleAll"),
          },
          { key: "date", header: t("colSentAt"), cell: (n) => formatDateTime(n.createdAt, locale) },
        ]}
      />
    </div>
  );
}
