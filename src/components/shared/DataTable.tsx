"use client";

import React, { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Download } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SearchInput } from "./SearchInput";
import { Pagination } from "./Pagination";
import { EmptyState } from "./EmptyState";
import { LoadingSkeleton } from "./LoadingSkeleton";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  exportValue?: (row: T) => string | number;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  isLoading = false,
  searchable = true,
  searchPlaceholder,
  searchFilter,
  pageSize = 8,
  emptyTitle,
  emptyDescription,
  exportFilename,
  toolbarExtra,
}: {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  isLoading?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchFilter?: (row: T, query: string) => boolean;
  pageSize?: number;
  emptyTitle?: string;
  emptyDescription?: string;
  exportFilename?: string;
  toolbarExtra?: React.ReactNode;
}) {
  const tCommon = useTranslations("common");
  const tShared = useTranslations("shared");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data;
    if (searchFilter) return data.filter((row) => searchFilter(row, q));
    return data.filter((row) =>
      JSON.stringify(row).toLowerCase().includes(q)
    );
  }, [data, query, searchFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const handleExportCsv = () => {
    if (!exportFilename) return;
    const headers = columns.map((c) => `"${c.header.replace(/"/g, '""')}"`).join(",");
    const rows = filtered.map((row) =>
      columns
        .map((c) => {
          const val = c.exportValue ? c.exportValue(row) : "";
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${exportFilename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return <LoadingSkeleton variant="table" count={5} />;
  }

  return (
    <Card className="overflow-hidden">
      {(searchable || toolbarExtra || exportFilename) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          {searchable ? (
            <SearchInput
              value={query}
              onChange={(val) => {
                setQuery(val);
                setPage(1);
              }}
              placeholder={searchPlaceholder ?? tShared("searchRecords")}
              className="w-full sm:max-w-xs"
            />
          ) : (
            <div />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {toolbarExtra}
            {exportFilename && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
              >
                <Download className="h-4 w-4" />
                {tCommon("exportCsv")}
              </Button>
            )}
          </div>
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title={emptyTitle ?? tShared("noRecordsFound")}
            description={emptyDescription ?? tShared("adjustSearchFilter")}
          />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((col) => (
                <TableHead key={col.key} className={col.className}>
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginated.map((row) => (
              <TableRow key={rowKey(row)}>
                {columns.map((col) => (
                  <TableCell key={col.key} className={col.className}>
                    {col.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {totalPages > 1 && (
        <div className="border-t border-slate-100 px-4 py-3">
          <Pagination
            page={safePage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </Card>
  );
}
