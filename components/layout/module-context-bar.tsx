"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MODULE_LABELS,
  resolveModuleFromPath,
  type AppModule,
} from "@/lib/modules";
import { cn } from "@/lib/utils";

const MODULE_HREF: Partial<Record<AppModule, string>> = {
  stock: "/stock",
  interventions: "/interventions",
  missions: "/ordres-mission",
  documents: "/documents",
  admin: "/utilisateurs",
  dashboard: "/tableau-de-bord",
};

const TONE: Partial<Record<AppModule, string>> = {
  stock: "bg-sky-500/10 text-sky-800 dark:text-sky-200",
  interventions: "bg-amber-500/10 text-amber-900 dark:text-amber-100",
  missions: "bg-violet-500/10 text-violet-900 dark:text-violet-100",
  documents: "bg-emerald-500/10 text-emerald-900 dark:text-emerald-100",
  admin: "bg-slate-500/10 text-slate-800 dark:text-slate-200",
};

export function ModuleContextBar() {
  const pathname = usePathname();
  const module = resolveModuleFromPath(pathname);
  if (!module || module === "dashboard") return null;

  const href = MODULE_HREF[module] ?? "/tableau-de-bord";

  return (
    <div
      className={cn(
        "mb-3 flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium md:mb-4",
        TONE[module] ?? "bg-muted text-muted-foreground",
      )}
    >
      <span className="uppercase tracking-wide opacity-70">Module</span>
      <Link href={href} className="underline-offset-2 hover:underline">
        {MODULE_LABELS[module]}
      </Link>
    </div>
  );
}
