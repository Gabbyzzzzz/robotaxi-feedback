import Link from "next/link";

export function SiteNav() {
  const items = [
    { href: "/",         label: "Dashboard" },
    { href: "/feedback", label: "反馈列表" },
    { href: "/insight",  label: "AI 洞察" },
  ];

  return (
    <nav className="border-b border-border bg-background">
      <div className="mx-auto max-w-screen-2xl px-6 h-12 flex items-center gap-6">
        <Link href="/" className="font-semibold text-sm tracking-tight text-foreground hover:text-[#FF6600]">
          Robotaxi · 反馈管理
        </Link>
        <ul className="flex items-center gap-4 text-sm">
          {items.map((it) => (
            <li key={it.href}>
              <Link
                href={it.href}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
