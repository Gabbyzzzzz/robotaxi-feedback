"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteNav() {
  const pathname = usePathname();

  const items = [
    { href: "/",         label: "Dashboard" },
    { href: "/feedback", label: "反馈列表" },
    { href: "/insight",  label: "AI 洞察" },
  ];

  return (
    <nav className="border-b border-border bg-background">
      <div className="mx-auto max-w-screen-2xl px-6 h-12 flex items-center gap-6">
        {/* Brand logo — Robotaxi 加粗橙色 + 反馈管理 深灰常规 */}
        <Link
          href="/"
          className="flex items-center gap-1 text-sm tracking-tight hover:opacity-80 transition-opacity"
        >
          <span className="font-bold text-[#FF6600]">Robotaxi</span>
          <span className="text-gray-700 font-normal">· 反馈管理</span>
        </Link>
        <ul className="flex items-center gap-4 text-sm">
          {items.map((it) => {
            // 精确匹配 "/"，避免 Dashboard 在 /feedback 或 /insight 时被误判为激活
            const isActive =
              it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
            return (
              <li key={it.href}>
                <Link
                  href={it.href}
                  className={
                    isActive
                      ? "text-[#FF6600] font-medium"
                      : "text-muted-foreground hover:text-foreground transition-colors"
                  }
                >
                  {it.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
