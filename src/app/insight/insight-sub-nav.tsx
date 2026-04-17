"use client";
import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "top-issues",      label: "Top Issues" },
  { id: "summary",         label: "整体摘要" },
  { id: "detail",          label: "问题详情" },
  { id: "recommendations", label: "产品建议" },
] as const;

export function InsightSubNav() {
  const [active, setActive] = useState<string>("top-issues");

  useEffect(() => {
    // 粘性导航高度；与 section 的 scrollMarginTop 保持一致
    const OFFSET = 80;

    function computeActive() {
      // 每个 tick 重新查询，能自动兼容晚挂载的分析 sections (#summary / #detail / #recommendations)
      type Pos = { id: (typeof SECTIONS)[number]["id"]; top: number };
      const positions: Pos[] = [];
      for (const { id } of SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        positions.push({ id, top: el.getBoundingClientRect().top });
      }

      if (positions.length === 0) return;

      // 页面底部时强制激活最后一个 section（避免最后一节因内容短、无法滚至阈值而永不激活）
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8;
      if (atBottom) {
        setActive((prev) => {
          const last = positions[positions.length - 1].id;
          return prev === last ? prev : last;
        });
        return;
      }

      // 选最后一个 top 已越过导航 (top - OFFSET <= 1) 的 section；
      // 若还没有任何 section 滚过顶部，则激活第一个
      let current: Pos["id"] = positions[0].id;
      for (const p of positions) {
        if (p.top - OFFSET <= 1) current = p.id;
        else break;
      }
      setActive((prev) => (prev === current ? prev : current));
    }

    // 用 rAF 节流滚动/resize 事件
    let rafId: number | null = null;
    function onScroll() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        computeActive();
      });
    }

    computeActive(); // 初始计算一次
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <nav className="sticky top-0 z-10 bg-background border-b border-border">
      <div className="mx-auto max-w-screen-2xl px-6 h-10 flex items-center gap-6">
        {SECTIONS.map(({ id, label }) => {
          const isActive = active === id;
          return (
            <a
              key={id}
              href={`#${id}`}
              className={[
                "text-sm transition-colors pb-0.5",
                isActive
                  ? "text-[#FF6600] border-b-2 border-[#FF6600] font-medium"
                  : "text-muted-foreground hover:text-foreground border-b-2 border-transparent",
              ].join(" ")}
            >
              {label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
