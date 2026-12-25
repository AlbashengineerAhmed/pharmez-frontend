"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight, Building2, FileSpreadsheet, PackageCheck, Pill, ShieldCheck } from "lucide-react";
import type {
  AiMedicineSearchResult,
  AiReportRecord,
  AiUsageSummary,
} from "@/types/ai.types";

export function AiProductResultCard({
  item,
}: {
  item: AiMedicineSearchResult & { slug?: string };
}) {
  const href = `/medicines/${encodeURIComponent(item.slug || item.medicineId)}`;

  return (
    <div className="group rounded-2xl border border-[#e2ddd0] bg-white p-4 shadow-xs transition hover:border-[#2d5ea8] hover:shadow-md">
      <Link href={href} className="block">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Pill className="h-4 w-4 text-[#2d5ea8]" />
              <h4 className="font-bold text-slate-900 group-hover:text-[#2d5ea8] transition-colors">
                {item.name}
              </h4>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2d5ea8] transition-colors" />
            </div>
            {item.nameAr ? (
              <p className="text-xs text-slate-500">{item.nameAr}</p>
            ) : null}
            <p className="mt-1 text-xs text-slate-600">
              {item.genericName} • {item.dosageForm} {item.strength}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${item.inStock
                ? "bg-[#2d5ea8]/10 text-[#1d427c]"
                : "bg-slate-100 text-slate-600"
              }`}
          >
            {item.inStock ? "In Stock" : "Out of Stock"}
          </span>
        </div>
      </Link>
      {item.availablePharmacies.length > 0 ? (
        <div className="mt-3 space-y-1.5 border-t border-[#efece4] pt-2">
          {item.availablePharmacies.slice(0, 3).map((p) => (
            <Link
              key={p.inventoryRecordId}
              href={`/pharmacies/${encodeURIComponent(p.pharmacyId)}`}
              className="flex items-center justify-between text-xs text-slate-700 hover:text-[#2d5ea8]"
            >
              <span className="underline-offset-2 hover:underline">{p.pharmacyName}</span>
              <span className="font-bold text-[#2d5ea8]">
                {p.sellingPrice} EGP ({p.availableQuantity})
              </span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function AiPharmacyResultCard({
  pharmacy,
}: {
  pharmacy: {
    id: string;
    slug?: string;
    name: string;
    city?: string;
    deliveryFee?: number;
    ratingAverage?: number;
  };
}) {
  return (
    <Link
      href={`/pharmacies/${encodeURIComponent(pharmacy.slug || pharmacy.id)}`}
      className="group flex items-center justify-between rounded-2xl border border-[#e2ddd0] bg-white p-3.5 shadow-xs transition hover:border-[#2d5ea8] hover:shadow-md"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#efece4] text-[#2d5ea8] group-hover:bg-[#2d5ea8] group-hover:text-white transition-colors">
          <Building2 className="h-4 w-4" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-slate-900 group-hover:text-[#2d5ea8] transition-colors">
              {pharmacy.name}
            </p>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2d5ea8] transition-colors" />
          </div>
          <p className="text-xs text-slate-500">
            {pharmacy.city ?? "Cairo"} • {pharmacy.deliveryFee ?? 25} EGP
          </p>
        </div>
      </div>
      {pharmacy.ratingAverage !== undefined ? (
        <span className="rounded-full bg-[#ffb000]/20 px-2.5 py-0.5 text-xs font-bold text-[#0f172a]">
          ★ {pharmacy.ratingAverage}
        </span>
      ) : null}
    </Link>
  );
}

export function AiOrderStatusCard({
  order,
}: {
  order: {
    id?: string;
    orderNumber: string;
    status: string;
    totalAmount?: number;
    paymentStatus?: string;
  };
}) {
  const href = order.id ? `/orders/${encodeURIComponent(order.id)}` : "/orders";

  return (
    <Link
      href={href}
      className="group flex items-center justify-between rounded-2xl border border-[#d8d2c3] bg-[#efece4] p-3.5 transition hover:border-[#2d5ea8] hover:bg-white"
    >
      <div className="flex items-center gap-3">
        <PackageCheck className="h-5 w-5 text-[#2d5ea8]" />
        <div>
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-bold text-slate-900 group-hover:text-[#2d5ea8] transition-colors">
              Order #{order.orderNumber}
            </p>
            <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2d5ea8] transition-colors" />
          </div>
          <p className="text-xs text-slate-600">
            {order.status}
            {order.paymentStatus ? ` • ${order.paymentStatus}` : ""}
          </p>
        </div>
      </div>
      {order.totalAmount !== undefined ? (
        <span className="text-sm font-bold text-[#1d427c]">
          {order.totalAmount} EGP
        </span>
      ) : null}
    </Link>
  );
}

export function AiReportCard({ report }: { report: AiReportRecord }) {
  return (
    <div className="rounded-[24px] border border-[#e2ddd0] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efece4] pb-3">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-[#2d5ea8]" />
          <h3 className="font-bold text-slate-900 capitalize">
            {report.scope} {report.period} Report
          </h3>
        </div>
        <span className="rounded-full bg-[#efece4] px-3 py-0.5 text-xs font-medium text-slate-700">
          {report.dataSource}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        {new Date(report.fromDate).toLocaleDateString()} —{" "}
        {new Date(report.toDate).toLocaleDateString()} •{" "}
        {new Date(report.createdAt).toLocaleString()}
      </p>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
        {report.explanation}
      </p>
      {report.warnings.length > 0 ? (
        <div className="mt-3 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800">
          {report.warnings.join(" • ")}
        </div>
      ) : null}
    </div>
  );
}

export function AiUsageCard({ usage }: { usage: AiUsageSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-2xl border border-[#e2ddd0] bg-white p-4">
        <p className="text-xs text-slate-500">Requests</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">
          {usage.totals.requestCount}
        </p>
        <p className="text-xs text-red-600">
          Failed: {usage.totals.failedCount}
        </p>
      </div>
      <div className="rounded-2xl border border-[#e2ddd0] bg-white p-4">
        <p className="text-xs text-slate-500">Total Tokens</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">
          {(usage.totals.inputTokens + usage.totals.outputTokens).toLocaleString()}
        </p>
        <p className="text-xs text-slate-500">
          In: {usage.totals.inputTokens} / Out: {usage.totals.outputTokens}
        </p>
      </div>
      <div className="rounded-2xl border border-[#e2ddd0] bg-white p-4">
        <p className="text-xs text-slate-500">Audio Minutes</p>
        <p className="mt-1 text-2xl font-bold text-slate-900">
          {usage.totals.audioMinutes} min
        </p>
      </div>
      <div className="rounded-2xl border border-[#d8d2c3] bg-[#efece4] p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1d427c]">
          <ShieldCheck className="h-4 w-4 text-[#2d5ea8]" />
          <span>Daily Quota</span>
        </div>
        <p className="mt-1 text-2xl font-bold text-[#0f172a]">
          {usage.quota.usedToday} / {usage.quota.dailyLimit}
        </p>
      </div>
    </div>
  );
}
