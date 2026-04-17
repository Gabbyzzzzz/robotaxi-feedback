"use client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SnapshotListItem } from "@/types/insight";

const LATEST_VALUE = "__latest__";
const LATEST_LABEL = "最新分析";

function formatSnapshotLabel(isoDate: string, issueCount: number): string {
  const d = new Date(isoDate);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm} · ${issueCount} 条问题`;
}

interface Props {
  items: SnapshotListItem[];
  value: string | null;                    // null = "最新分析" (D-11)
  onChange: (id: string | null) => void;
}

export function SnapshotSelect({ items, value, onChange }: Props) {
  const selectValue = value ?? LATEST_VALUE;
  // base-ui 的 SelectValue 默认只渲染 value 本身（会看到 "__latest__"），
  // 必须使用 children-as-function 自己渲染标签文案。
  const renderLabel = (v: unknown) => {
    if (v == null || v === LATEST_VALUE) return LATEST_LABEL;
    const match = items.find((s) => s.id === v);
    return match ? formatSnapshotLabel(match.generatedAt, match.issueCount) : LATEST_LABEL;
  };
  return (
    <Select
      value={selectValue}
      onValueChange={(v) => onChange(v === LATEST_VALUE ? null : v)}
    >
      <SelectTrigger className="w-[320px]">
        <SelectValue placeholder={LATEST_LABEL}>
          {renderLabel}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {/* D-11: "最新分析" 是第一项 */}
        <SelectItem value={LATEST_VALUE}>{LATEST_LABEL}</SelectItem>
        {items.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {/* D-09 格式；D-10: 不展示 modelVersion */}
            {formatSnapshotLabel(s.generatedAt, s.issueCount)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
