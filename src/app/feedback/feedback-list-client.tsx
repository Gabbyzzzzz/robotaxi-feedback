"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useFeedbackQuery, useFeedbackData } from "./use-feedback-query";
import { FilterBar } from "./filter-bar";
import { ActiveFilters } from "./active-filters";
import { FeedbackTable } from "./feedback-table";
import { PaginationControls } from "./pagination-controls";
import { FeedbackDetailSheet } from "./feedback-detail-sheet";
import type { FeedbackListItem } from "@/types/feedback";

export function FeedbackListClient() {
  const { query, updateQuery } = useFeedbackQuery();
  const { data, loading, error, refetch } = useFeedbackData(query);

  const [selectedItem, setSelectedItem] = useState<FeedbackListItem | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const handleRowClick = (item: FeedbackListItem) => {
    setSelectedItem(item);
    setSheetOpen(true);
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-4">
      <FilterBar query={query} onChange={updateQuery} />
      <ActiveFilters query={query} total={data?.total ?? null} onChange={updateQuery} />

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center justify-between">
          <span>加载失败：{error}</span>
          <Button size="sm" variant="outline" onClick={refetch}>重试</Button>
        </div>
      ) : null}

      <FeedbackTable
        items={data?.items ?? []}
        loading={loading}
        onRowClick={handleRowClick}
        sort={query.sort}
        onSortChange={(s) => updateQuery({ ...query, sort: s, page: 1 })}
      />

      {data ? (
        <PaginationControls
          page={data.page}
          totalPages={data.totalPages}
          onPageChange={(p) => updateQuery({ ...query, page: p })}
        />
      ) : null}

      <FeedbackDetailSheet
        item={selectedItem}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </div>
  );
}
