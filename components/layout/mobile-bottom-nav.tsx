"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDownToLine,
  LayoutDashboard,
  Menu,
  Package,
  ScanLine,
} from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const TABS = [
  {
    href: "/tableau-de-bord",
    label: "Accueil",
    icon: LayoutDashboard,
    match: (path: string) => path.startsWith("/tableau-de-bord"),
  },
  {
    href: "/stock",
    label: "Stock",
    icon: Package,
    match: (path: string) =>
      path === "/stock" ||
      path.startsWith("/stock/ajustement") ||
      path.startsWith("/stock/sortie"),
  },
  {
    href: "/stock/reception",
    label: "Entrée",
    icon: ArrowDownToLine,
    match: (path: string) => path.startsWith("/stock/reception"),
  },
  {
    href: "/scan",
    label: "Scan",
    icon: ScanLine,
    match: (path: string) => path.startsWith("/scan"),
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur md:hidden supports-backdrop-filter:bg-background/90"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Navigation principale"
    >
      <ul className="grid h-16 grid-cols-5">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = tab.match(pathname);
          return (
            <li key={tab.href} className="min-w-0">
              <Link
                href={tab.href}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className={cn("size-5", active && "stroke-[2.25px]")} />
                <span className="truncate">{tab.label}</span>
              </Link>
            </li>
          );
        })}
        <li className="min-w-0">
          <button
            type="button"
            className="flex h-full w-full flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
            onClick={() => setOpenMobile(true)}
            aria-label="Plus de menus"
          >
            <Menu className="size-5" />
            <span>Plus</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
