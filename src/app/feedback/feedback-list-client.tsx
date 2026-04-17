"use client";

import { Button } from "@/components/ui/button";
import { useFeedbackQuery, useFeedbackData } from "./use-feedback-query";
import { FilterBar } from "./filter-bar";
import { ActiveFilters } from "./active-filters";
import { FeedbackTable } from "./feedback-table";
import { PaginationControls } from "./pagination-controls";
import type { FeedbackListItem } from "@/types/feedback";

/**
 * /feedback 页面的顶层客户端组件，负责：
 * - URL 驱动的 query 状态（via useFeedbackQuery，D-10）
 * - 数据请求（via useFeedbackData，D-11）
 * - 组合 FilterBar + ActiveFilters + FeedbackTable + PaginationControls
 *
 * plan 02-03 将把 onRowClick 接入 Sheet 详情面板（D-08/D-09）。
 */
export function FeedbackListClient() {
  const { query, updateQuery } = useFeedbackQuery();
  const { data, loading, error, refetch } = useFeedbackData(query);

  // plan 02-03: 在此处打开 detail Sheet
  const handleRowClick = (_item: FeedbackListItem) => {
    // 预留接口——plan 02-03 接入
  };

  return (
    <div className="mx-auto max-w-screen-2xl px-6 py-6 space-y-4">
      {/* 筛选栏 (D-01/D-02/D-03) */}
      <FilterBar query={query} onChange={updateQuery} />

      {/* 活跃筛选标签 + 总条数 (D-04 / LIST-04) */}
      <ActiveFilters query={query} total={data?.total ?? null} onChange={updateQuery} />

      {/* 错误状态 + 重试 */}
      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex items-center justify-between">
          <span>加载失败：{error}</span>
          <Button size="sm" variant="outline" onClick={refetch}>
            重试
          </Button>
        </div>
      ) : null}

      {/* 反馈列表表格 (D-05/D-06/D-07) */}
      <FeedbackTable
        items={data?.items ?? []}
        loading={loading}
        onRowClick={handleRowClick}
      />

      {/* 分页控件 (D-12) */}
      {data ? (
        <PaginationControls
          page={data.page}
          totalPages={data.totalPages}
          onPageChange={(p) => updateQuery({ ...query, page: p })}
        />
      ) : null}
    </div>
  );
}
