"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  Package,
  UserRound,
} from "lucide-react";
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
      path.startsWith("/stock/") ||
      path.startsWith("/scan") ||
      path.startsWith("/articles") ||
      path.startsWith("/mouvements") ||
      path.startsWith("/transferts") ||
      path.startsWith("/inventaires") ||
      path.startsWith("/equipements"),
  },
  {
    href: "/interventions",
    label: "Interventions",
    icon: ClipboardList,
    match: (path: string) => path.startsWith("/interventions"),
  },
  {
    href: "/documents",
    label: "Documents",
    icon: FileText,
    match: (path: string) => path.startsWith("/documents"),
  },
  {
    href: "/profil",
    label: "Profil",
    icon: UserRound,
    match: (path: string) =>
      path.startsWith("/profil") ||
      path.startsWith("/parametres") ||
      path.startsWith("/utilisateurs") ||
      path.startsWith("/notifications"),
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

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
                  "flex h-full flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium touch-manipulation",
                  active
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon
                  className={cn("size-5", active && "stroke-[2.25px]")}
                  aria-hidden
                />
                <span className="max-w-full truncate">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
