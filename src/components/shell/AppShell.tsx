"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  Compass,
  Map,
  Layers,
  SlidersHorizontal,
  PieChart,
  TrendingUp,
  BookOpen,
  ClipboardList,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLifeStore } from "@/lib/store/useLifeStore";

const NAV = [
  { href: "/", label: "Today", icon: Compass },
  { href: "/life-map", label: "Life Map", icon: Map },
  { href: "/experiences", label: "Experiences", icon: Layers },
  { href: "/simulator", label: "Simulator", icon: SlidersHorizontal },
  { href: "/portfolio", label: "Portfolio", icon: PieChart },
  { href: "/frontier", label: "Frontier", icon: TrendingUp },
  { href: "/memories", label: "Memories", icon: BookOpen },
  { href: "/review", label: "Review", icon: ClipboardList },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hydrate = useLifeStore((s) => s.hydrate);
  const hydrated = useLifeStore((s) => s.hydrated);
  useEffect(() => hydrate(), [hydrate]);

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-border bg-bg px-4 py-6 md:flex">
        <Link href="/" className="mb-8 px-2">
          <div className="font-serif text-xl text-fg">Life Portfolio</div>
          <div className="text-[11px] text-fg-faint">Temporal value simulator</div>
        </Link>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors",
                  active ? "bg-elev font-medium text-fg shadow-sm" : "text-fg-muted hover:bg-elev/60 hover:text-fg",
                )}
              >
                <Icon size={15} strokeWidth={1.75} className={active ? "text-accent" : ""} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto px-2 text-[11px] leading-relaxed text-fg-faint">
          Models here are not predictions. They make hidden trade-offs visible.
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-1 overflow-x-auto border-b border-border bg-bg/90 px-3 py-2 backdrop-blur md:hidden">
          {NAV.map(({ href, label }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn("whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs", active ? "bg-elev font-medium text-fg shadow-sm" : "text-fg-muted")}
              >
                {label}
              </Link>
            );
          })}
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 md:px-10 md:py-10">
          {hydrated ? children : <div className="h-40" />}
        </main>
      </div>
    </div>
  );
}
