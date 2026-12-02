"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileCheck2,
  LayoutDashboard,
  Menu,
  Package,
  Wrench,
} from "lucide-react";
import { NAV_SECTIONS } from "@/lib/constants";
import { userHasModuleAccess } from "@/lib/modules";
import type { AppRole } from "@/types/database";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type Tab = {
  id: string;
  href: string;
  label: string;
  icon: typeof Package;
  match: (path: string) => boolean;
  visible: (roles: AppRole[]) => boolean;
};

const TABS: Tab[] = [
  {
    id: "home",
    href: "/tableau-de-bord",
    label: "Accueil",
    icon: LayoutDashboard,
    match: (path) => path.startsWith("/tableau-de-bord"),
    visible: (roles) => userHasModuleAccess(roles, "dashboard"),
  },
  {
    id: "stock",
    href: "/stock",
    label: "Stock",
    icon: Package,
    match: (path) =>
      path === "/stock" ||
      path.startsWith("/stock/") ||
      path.startsWith("/scan") ||
      path.startsWith("/articles") ||
      path.startsWith("/categories") ||
      path.startsWith("/marques") ||
      path.startsWith("/mouvements") ||
      path.startsWith("/transferts") ||
      path.startsWith("/inventaires") ||
      path.startsWith("/equipements") ||
      path.startsWith("/fournisseurs") ||
      path.startsWith("/rapports"),
    visible: (roles) => userHasModuleAccess(roles, "stock"),
  },
  {
    id: "interventions",
    href: "/interventions",
    label: "Interventions",
    icon: Wrench,
    match: (path) =>
      path.startsWith("/interventions") ||
      path.startsWith("/personnel") ||
      path.startsWith("/vehicules") ||
      path.startsWith("/planning"),
    visible: (roles) => userHasModuleAccess(roles, "interventions"),
  },
  {
    id: "missions",
    href: "/ordres-mission",
    label: "Missions",
    icon: FileCheck2,
    match: (path) =>
      path.startsWith("/ordres-mission") || path.startsWith("/documents"),
    visible: (roles) =>
      userHasModuleAccess(roles, "missions") ||
      userHasModuleAccess(roles, "documents"),
  },
];

export function MobileBottomNav({ roles }: { roles: AppRole[] }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const tabs = useMemo(
    () => TABS.filter((tab) => tab.visible(roles)),
    [roles],
  );

  const moreSections = useMemo(
    () =>
      NAV_SECTIONS.map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            roles.includes("ADMIN") ||
            item.roles.some((r) => roles.includes(r)),
        ),
      })).filter((section) => section.items.length > 0),
    [roles],
  );

  const cols = Math.min(tabs.length + 1, 5);

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 backdrop-blur md:hidden supports-backdrop-filter:bg-background/90"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Navigation principale"
      >
        <ul
          className="grid h-16"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(pathname);
            return (
              <li key={tab.id} className="min-w-0">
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
          <li className="min-w-0">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={cn(
                "flex h-full w-full flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium touch-manipulation",
                moreOpen
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Menu className="size-5" aria-hidden />
              <span>Plus</span>
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-2xl">
          <SheetHeader>
            <SheetTitle>Modules SRM Pilot</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 pb-6 pt-2">
            {moreSections.map((section) => (
              <div key={section.id} className="space-y-1.5">
                <p className="px-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {section.label}
                </p>
                <div className="grid gap-1">
                  {section.items.map((item) => (
                    <Button
                      key={`${section.id}-${item.href}`}
                      variant="ghost"
                      className="h-11 justify-start"
                      asChild
                    >
                      <Link
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                      >
                        {item.title}
                      </Link>
                    </Button>
                  ))}
                </div>
              </div>
            ))}
            <Button
              variant="outline"
              className="w-full"
              asChild
              onClick={() => setMoreOpen(false)}
            >
              <Link href="/profil">Mon profil</Link>
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
