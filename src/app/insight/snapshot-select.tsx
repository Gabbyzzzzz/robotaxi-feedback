"use client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { SnapshotListItem } from "@/types/insight";

const LATEST_VALUE = "__latest__";

function formatSnapshotLabel(isoDate: string, issueCount: number): string {
  const d = new Date(isoDate);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm} · ${issueCount} issues`;
}

interface Props {
  items: SnapshotListItem[];
  value: string | null;                    // null = "Latest analysis" (D-11)
  onChange: (id: string | null) => void;
}

export function SnapshotSelect({ items, value, onChange }: Props) {
  const selectValue = value ?? LATEST_VALUE;
  return (
    <Select
      value={selectValue}
      onValueChange={(v) => onChange(v === LATEST_VALUE ? null : v)}
    >
      <SelectTrigger className="w-[320px]">
        <SelectValue placeholder="Latest analysis" />
      </SelectTrigger>
      <SelectContent>
        {/* D-11: "Latest analysis" 是第一项 */}
        <SelectItem value={LATEST_VALUE}>Latest analysis</SelectItem>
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
