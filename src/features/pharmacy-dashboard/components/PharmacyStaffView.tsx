"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";
import { pharmaciesApi } from "@/services/api";
import { isMockApiMode } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth.store";
import type { PharmacyStaffMember } from "@/types";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { FormField } from "@/components/shared/FormField";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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

const ALL_PERMISSIONS = [
  { key: "orders.manage", label: "Accept & Prepare Orders" },
  { key: "prescriptions.review", label: "Review Prescriptions" },
  { key: "inventory.edit", label: "Edit Inventory & Prices" },
  { key: "batches.manage", label: "Manage Stock Batches" },
  { key: "chats.reply", label: "Reply to Customer Chats" },
  { key: "offers.manage", label: "Manage Store Offers" },
];

export function PharmacyStaffView() {
  const user = useAuthStore((s) => s.user);
  const pharmacyId = user?.pharmacyId ?? (isMockApiMode() ? "ph-1" : "");
  const queryClient = useQueryClient();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+20 ");
  const [roleTitle, setRoleTitle] =
    useState<PharmacyStaffMember["roleTitle"]>("Pharmacist");

  const { data: staff = [] } = useQuery({
    queryKey: ["pharmacy-staff", pharmacyId],
    queryFn: () => pharmaciesApi.listStaff(pharmacyId),
    enabled: Boolean(pharmacyId),
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      pharmaciesApi.inviteStaff(pharmacyId, {
        name,
        email,
        phone,
        roleTitle,
        permissions: ["orders.manage", "prescriptions.review"],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pharmacy-staff", pharmacyId] });
      setInviteOpen(false);
      setName("");
      setEmail("");
      toast.success("Staff invitation sent!");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to invite staff member");
    },
  });

  const permMutation = useMutation({
    mutationFn: ({
      staffId,
      permissions,
    }: {
      staffId: string;
      permissions: string[];
    }) => pharmaciesApi.updateStaffPermissions(pharmacyId, staffId, permissions),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["pharmacy-staff", pharmacyId] });
      toast.success("Permissions updated");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update permissions");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Staff &amp; Permissions Matrix
          </h2>
          <p className="text-sm text-slate-500">
            Invite pharmacists or inventory staff and control module access.
          </p>
        </div>

        <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4" />
              Invite Staff Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite Pharmacy Staff</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <FormField label="Full Name" required>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Dr. Aya Mahmoud"
                />
              </FormField>
              <FormField label="Work Email" required>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aya@pharmacy.eg"
                />
              </FormField>
              <FormField label="Phone" required>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </FormField>
              <FormField label="Role Title" required>
                <Select
                  value={roleTitle}
                  onValueChange={(v) =>
                    setRoleTitle(v as PharmacyStaffMember["roleTitle"])
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Senior Pharmacist">Senior Pharmacist</SelectItem>
                    <SelectItem value="Pharmacist">Pharmacist</SelectItem>
                    <SelectItem value="Inventory Manager">Inventory Manager</SelectItem>
                    <SelectItem value="Cashier">Cashier</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setInviteOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!name.trim() || !email.trim() || inviteMutation.isPending}
                onClick={() => inviteMutation.mutate()}
              >
                Send Invitation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {staff.map((member) => (
          <div
            key={member.id}
            className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{member.name}</h3>
                <p className="text-xs text-slate-500">
                  {member.roleTitle} • {member.email} • {member.phone}
                </p>
              </div>
              <StatusBadge status={member.status} />
            </div>

            <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_PERMISSIONS.map((perm) => {
                const checked = member.permissions.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(next) => {
                        const nextList = next
                          ? [...member.permissions, perm.key]
                          : member.permissions.filter((p) => p !== perm.key);
                        permMutation.mutate({
                          staffId: member.id,
                          permissions: nextList,
                        });
                      }}
                    />
                    <span>{perm.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
