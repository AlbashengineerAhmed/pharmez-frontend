"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { usersApi } from "@/services/api";
import type { AccountStatus, User, UserRole } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FilterPanel } from "@/components/shared/FilterPanel";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDate } from "@/utils/date";

export function AdminUsersView() {
  const t = useTranslations("adminPortal.users");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const { locale } = useAppLocale();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<UserRole | "all">("all");
  const [status, setStatus] = useState<AccountStatus | "all">("all");

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users", role, status],
    queryFn: () => usersApi.listUsers({ role, status }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: AccountStatus }) =>
      usersApi.updateUserStatus(id, nextStatus),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      const displayName = locale === "ar" && updated.nameAr ? updated.nameAr : updated.name;
      toast.success(t("statusUpdatedToast", { name: displayName, status: tStatus(updated.status) }));
    },
  });

  const getRoleLabel = (userRole: UserRole) => {
    switch (userRole) {
      case "customer":
        return t("role_customer");
      case "pharmacy_owner":
        return t("role_pharmacy_owner");
      case "pharmacy_staff":
        return t("role_pharmacy_staff");
      case "delivery":
        return t("role_delivery");
      case "admin":
        return t("role_admin");
    }
  };

  const columns: DataTableColumn<User>[] = [
    {
      key: "name",
      header: t("colUser"),
      cell: (u) => (
        <div>
          <p className="font-bold text-slate-900">
            {locale === "ar" && u.nameAr ? u.nameAr : u.name}
          </p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
      exportValue: (u) => (locale === "ar" && u.nameAr ? u.nameAr : u.name),
    },
    {
      key: "phone",
      header: t("colPhone"),
      cell: (u) => u.phone,
      exportValue: (u) => u.phone,
    },
    {
      key: "role",
      header: t("colRole"),
      cell: (u) => (
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
          {getRoleLabel(u.role)}
        </span>
      ),
      exportValue: (u) => getRoleLabel(u.role),
    },
    {
      key: "status",
      header: tCommon("status"),
      cell: (u) => <StatusBadge status={u.status} />,
      exportValue: (u) => tStatus(u.status),
    },
    {
      key: "joined",
      header: t("colCreated"),
      cell: (u) => formatDate(u.createdAt, locale),
    },
    {
      key: "actions",
      header: tCommon("actions"),
      cell: (u) => (
        <Button
          size="sm"
          variant={u.status === "active" ? "destructive" : "default"}
          onClick={() =>
            statusMutation.mutate({
              id: u.id,
              nextStatus: u.status === "active" ? "suspended" : "active",
            })
          }
        >
          {u.status === "active" ? t("suspend") : t("activate")}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("title")}</h2>
        <p className="text-sm text-slate-500">
          {t("subtitle")}
        </p>
      </div>

      <FilterPanel
        onReset={() => {
          setRole("all");
          setStatus("all");
        }}
      >
        <Select value={role} onValueChange={(v) => setRole(v as UserRole | "all")}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allRoles")}</SelectItem>
            <SelectItem value="customer">{t("role_customer")}</SelectItem>
            <SelectItem value="pharmacy_owner">{t("role_pharmacy_owner")}</SelectItem>
            <SelectItem value="pharmacy_staff">{t("role_pharmacy_staff")}</SelectItem>
            <SelectItem value="delivery">{t("role_delivery")}</SelectItem>
            <SelectItem value="admin">{t("role_admin")}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={status}
          onValueChange={(v) => setStatus(v as AccountStatus | "all")}
        >
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("allStatuses")}</SelectItem>
            <SelectItem value="active">{tStatus("active")}</SelectItem>
            <SelectItem value="suspended">{tStatus("suspended")}</SelectItem>
            <SelectItem value="pending">{tStatus("pending")}</SelectItem>
          </SelectContent>
        </Select>
      </FilterPanel>

      <DataTable
        data={users}
        columns={columns}
        rowKey={(u) => u.id}
        isLoading={isLoading}
        exportFilename="pharmez-users"
      />
    </div>
  );
}
