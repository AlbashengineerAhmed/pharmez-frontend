"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus } from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { adminApi, deliveryApi } from "@/services/api";
import type { DeliveryAgent } from "@/types";
import { useAppLocale } from "@/providers/LocaleContext";
import { DataTable } from "@/components/shared/DataTable";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { ChartCard } from "@/components/shared/ChartCard";
import { FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatDateTime } from "@/utils/date";

export function AdminDeliveryAgentsView() {
  const t = useTranslations("adminPortal.operations");
  const tCommon = useTranslations("common");
  const tStatus = useTranslations("status");
  const queryClient = useQueryClient();
  const { data: agents = [], isLoading } = useQuery({
    queryKey: ["admin-delivery-agents"],
    queryFn: () => deliveryApi.listDeliveryAgents(),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: DeliveryAgent["status"] }) =>
      deliveryApi.updateAgentStatus(id, status),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-delivery-agents"] });
      toast.success(
        t("agentStatusUpdated", {
          name: updated.name,
          status: tStatus(updated.status),
        })
      );
    },
  });

  const vehicleLabels: Record<DeliveryAgent["vehicleType"], string> = {
    Motorcycle: t("vehicleMotorcycle"),
    Bicycle: t("vehicleBicycle"),
    Van: t("vehicleVan"),
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("deliveryAgentsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("deliveryAgentsSubtitle")}</p>
      </div>

      <DataTable
        data={agents}
        rowKey={(a) => a.id}
        isLoading={isLoading}
        exportFilename="delivery-agents"
        columns={[
          {
            key: "name",
            header: t("colCourier"),
            cell: (a) => (
              <div>
                <p className="font-bold text-slate-900">{a.name}</p>
                <p className="text-xs text-slate-500">{a.phone} • {a.zone}</p>
              </div>
            ),
            exportValue: (a) => a.name,
          },
          {
            key: "veh",
            header: t("colVehicle"),
            cell: (a) => `${vehicleLabels[a.vehicleType] ?? a.vehicleType} (${a.plateNumber})`,
          },
          { key: "comp", header: t("colDeliveries"), cell: (a) => a.completedDeliveries },
          { key: "sla", header: t("colOnTime"), cell: (a) => `${a.onTimeRate}%` },
          { key: "cod", header: t("colCodToday"), cell: (a) => <CurrencyDisplay amount={a.cashCollectedToday} /> },
          { key: "status", header: tCommon("status"), cell: (a) => <StatusBadge status={a.status} /> },
          {
            key: "act",
            header: t("colAction"),
            cell: (a) => (
              <Button
                size="sm"
                variant={a.status === "active" ? "destructive" : "default"}
                onClick={() =>
                  statusMutation.mutate({
                    id: a.id,
                    status: a.status === "active" ? "suspended" : "active",
                  })
                }
              >
                {a.status === "active" ? t("suspend") : t("approveActivate")}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

const SLA_TREND_BASE = [
  { key: "week1", onTime: 94.2, rxSla: 14 },
  { key: "week2", onTime: 95.8, rxSla: 12 },
  { key: "week3", onTime: 96.5, rxSla: 11 },
  { key: "week4", onTime: 97.4, rxSla: 9 },
] as const;

export function AdminReportsView() {
  const t = useTranslations("adminPortal.operations");
  const slaTrend = useMemo(
    () =>
      SLA_TREND_BASE.map((item) => ({
        week: t(item.key),
        onTime: item.onTime,
        rxSla: item.rxSla,
      })),
    [t]
  );

  const exportCsv = () => {
    const csv = [
      t("csvHeader"),
      ...slaTrend.map((r) => `${r.week},${r.onTime},${r.rxSla}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "platform-sla-report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(t("reportExported"));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t("reportsTitle")}</h2>
          <p className="text-sm text-slate-500">{t("reportsSubtitle")}</p>
        </div>
        <Button onClick={exportCsv}>
          <Download className="h-4 w-4" />
          {t("exportSlaCsv")}
        </Button>
      </div>

      <ChartCard title={t("slaChartTitle")} description={t("slaChartDesc")}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={slaTrend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2ddd0" />
            <XAxis dataKey="week" />
            <YAxis domain={[90, 100]} />
            <Tooltip />
            <Line type="monotone" dataKey="onTime" stroke="#2d5ea8" strokeWidth={3} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

export function AdminSettingsView() {
  const t = useTranslations("adminPortal.operations");
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ["platform-settings"],
    queryFn: () => adminApi.getSettings(),
  });

  const { data: areas = [] } = useQuery({
    queryKey: ["service-areas"],
    queryFn: () => adminApi.listServiceAreas(),
  });

  const [deliveryFee, setDeliveryFee] = useState(25);
  const [freeThreshold, setFreeThreshold] = useState(500);
  const [commission, setCommission] = useState(8.5);
  const [codGlobal, setCodGlobal] = useState(true);
  const [initialized, setInitialized] = useState(false);

  const [gov, setGov] = useState(() => t("defaultGovernorate"));
  const [city, setCity] = useState("");
  const [areaFee, setAreaFee] = useState(30);

  if (settings && !initialized) {
    setDeliveryFee(settings.defaultDeliveryFee);
    setFreeThreshold(settings.freeDeliveryThreshold);
    setCommission(settings.commissionPercentage);
    setCodGlobal(settings.codGlobalEnabled);
    setInitialized(true);
  }

  const saveSettings = useMutation({
    mutationFn: () =>
      adminApi.updateSettings({
        defaultDeliveryFee: Number(deliveryFee),
        freeDeliveryThreshold: Number(freeThreshold),
        commissionPercentage: Number(commission),
        codGlobalEnabled: codGlobal,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
      toast.success(t("settingsSaved"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("settingsSaveError"));
    },
  });

  const addArea = useMutation({
    mutationFn: () =>
      adminApi.createServiceArea({
        governorate: gov,
        city,
        baseDeliveryFee: Number(areaFee),
        freeDeliveryThreshold: Number(freeThreshold),
        estimatedMinutes: 35,
        isActive: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["service-areas"] });
      setCity("");
      toast.success(t("areaAdded"));
    },
    onError: (err: Error) => {
      toast.error(err.message || t("areaAddError"));
    },
  });

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("settingsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("settingsSubtitle")}</p>
      </div>

      <div className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 sm:grid-cols-2">
        <FormField label={t("defaultDeliveryFeeLabel")}>
          <Input
            type="number"
            value={deliveryFee}
            onChange={(e) => setDeliveryFee(Number(e.target.value))}
          />
        </FormField>
        <FormField label={t("freeDeliveryThresholdLabel")}>
          <Input
            type="number"
            value={freeThreshold}
            onChange={(e) => setFreeThreshold(Number(e.target.value))}
          />
        </FormField>
        <FormField label={t("platformCommissionLabel")}>
          <Input
            type="number"
            step="0.5"
            value={commission}
            onChange={(e) => setCommission(Number(e.target.value))}
          />
        </FormField>
        <div className="flex items-end">
          <label className="flex w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm font-semibold">
            <span>{t("globalCodLabel")}</span>
            <Switch checked={codGlobal} onCheckedChange={setCodGlobal} />
          </label>
        </div>
        <div className="sm:col-span-2">
          <Button onClick={() => saveSettings.mutate()}>{t("saveGeneralSettings")}</Button>
        </div>
      </div>

      {/* Service Area Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">{t("serviceAreaConfigTitle")}</h3>
        <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 sm:grid-cols-4">
          <Input value={gov} onChange={(e) => setGov(e.target.value)} placeholder={t("governoratePlaceholder")} />
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder={t("cityPlaceholder")} />
          <Input type="number" value={areaFee} onChange={(e) => setAreaFee(Number(e.target.value))} placeholder={t("feePlaceholder")} />
          <Button disabled={!city.trim()} onClick={() => addArea.mutate()}>
            <Plus className="h-4 w-4" />
            {t("addZone")}
          </Button>
        </div>

        <DataTable
          data={areas}
          rowKey={(a) => a.id}
          columns={[
            { key: "gov", header: t("colGovernorate"), cell: (a) => a.governorate },
            { key: "city", header: t("colCity"), cell: (a) => a.city },
            { key: "fee", header: t("colBaseFee"), cell: (a) => <CurrencyDisplay amount={a.baseDeliveryFee} /> },
            { key: "eta", header: t("colEta"), cell: (a) => t("minutesEta", { minutes: a.estimatedMinutes }) },
            {
              key: "active",
              header: t("colCovered"),
              cell: (a) => (
                <Switch
                  checked={a.isActive}
                  onCheckedChange={() =>
                    adminApi
                      .toggleServiceArea(a.id)
                      .then(() => queryClient.invalidateQueries({ queryKey: ["service-areas"] }))
                  }
                />
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function AdminAuditLogsView() {
  const t = useTranslations("adminPortal.operations");
  const { locale } = useAppLocale();
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: () => adminApi.listAuditLogs(),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{t("auditLogsTitle")}</h2>
        <p className="text-sm text-slate-500">{t("auditLogsSubtitle")}</p>
      </div>
      <DataTable
        data={logs}
        rowKey={(l) => l.id}
        isLoading={isLoading}
        exportFilename="pharmez-audit-logs"
        columns={[
          { key: "actor", header: t("colActor"), cell: (l) => `${l.actorName} (${l.actorRole})` },
          { key: "action", header: t("colAction"), cell: (l) => <span className="font-mono text-xs font-bold text-[#2d5ea8]">{l.action}</span> },
          { key: "entity", header: t("colEntity"), cell: (l) => `${l.entityType} #${l.entityId}` },
          { key: "sum", header: t("colSummary"), cell: (l) => l.summary },
          { key: "ip", header: t("colIp"), cell: (l) => l.ipAddress },
          { key: "date", header: t("colTime"), cell: (l) => formatDateTime(l.createdAt, locale) },
        ]}
      />
    </div>
  );
}
