"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/services/api";
import { DataTable } from "@/components/shared/DataTable";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AdminRolesView() {
  const t = useTranslations("adminPortal.rbac");
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => adminApi.listRoles(),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminApi.createRole({
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        description,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
      setOpen(false);
      setName("");
      setDescription("");
      toast.success(t("roleCreatedToast"));
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("rolesTitle")}</h2>
          <p className="text-sm text-slate-500">{t("rolesSubtitle")}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" />{t("addRole")}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("createRoleDialogTitle")}</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2">
              <FormField label={t("roleNameLabel")} required>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("roleNamePlaceholder")} />
              </FormField>
              <FormField label={t("descriptionLabel")} required>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} />
              </FormField>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>{t("cancelBtn")}</Button>
              <Button disabled={!name.trim()} onClick={() => createMutation.mutate()}>{t("saveRoleBtn")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <DataTable
        data={roles}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        columns={[
          { key: "name", header: t("colRole"), cell: (r) => <span className="font-bold">{r.name}</span> },
          { key: "slug", header: t("colKey"), cell: (r) => r.slug },
          { key: "desc", header: t("colDescription"), cell: (r) => r.description },
          { key: "users", header: t("colAssignedUsers"), cell: (r) => r.usersCount },
        ]}
      />
    </div>
  );
}

export function AdminPrivilegesView() {
  const t = useTranslations("adminPortal.rbac");
  const queryClient = useQueryClient();
  const { data: privileges = [], isLoading } = useQuery({
    queryKey: ["admin-privileges"],
    queryFn: () => adminApi.listPrivileges(),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      privilegeId,
      roleSlug,
      enabled,
    }: {
      privilegeId: string;
      roleSlug: string;
      enabled: boolean;
    }) => adminApi.updatePrivilege(privilegeId, roleSlug, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-privileges"] });
      toast.success(t("privilegeUpdatedToast"));
    },
  });

  const roleColumns = [
    { slug: "admin", label: t("roleAdmin") },
    { slug: "pharmacy_owner", label: t("rolePharmacyOwner") },
    { slug: "pharmacy_staff", label: t("rolePharmacyStaff") },
    { slug: "delivery", label: t("roleDelivery") },
    { slug: "customer", label: t("roleCustomer") },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("privilegesTitle")}</h2>
        <p className="text-sm text-slate-500">{t("privilegesSubtitle")}</p>
      </div>

      <DataTable
        data={privileges}
        rowKey={(p) => p.id}
        isLoading={isLoading}
        searchable={false}
        columns={[
          {
            key: "res",
            header: t("colResource"),
            cell: (p) => <span className="font-bold text-slate-900">{p.resource}</span>,
          },
          {
            key: "act",
            header: t("colAction"),
            cell: (p) => <span className="capitalize text-xs font-semibold">{p.action}</span>,
          },
          ...roleColumns.map((rc) => ({
            key: rc.slug,
            header: rc.label,
            cell: (p: (typeof privileges)[number]) => (
              <Checkbox
                checked={Boolean(p.roles[rc.slug])}
                onCheckedChange={(checked) =>
                  updateMutation.mutate({
                    privilegeId: p.id,
                    roleSlug: rc.slug,
                    enabled: checked === true,
                  })
                }
              />
            ),
          })),
        ]}
      />
    </div>
  );
}
