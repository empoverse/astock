import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ClipboardList,
  FileCheck2,
  FileText,
  ScanLine,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";
import type { AppRole } from "@/types/database";
import { userHasModuleAccess } from "@/lib/modules";
import { cn } from "@/lib/utils";

type Action = {
  href: string;
  label: string;
  description: string;
  icon: typeof ScanLine;
  roles?: AppRole[];
  module: "stock" | "interventions" | "missions" | "documents";
};

const ACTIONS: Action[] = [
  {
    href: "/stock/reception",
    label: "Entrée stock",
    description: "Réception / approvisionnement",
    icon: ArrowDownToLine,
    module: "stock",
  },
  {
    href: "/stock/sortie",
    label: "Sortie stock",
    description: "Livraison ou consommation",
    icon: ArrowUpFromLine,
    module: "stock",
  },
  {
    href: "/scan",
    label: "Scanner",
    description: "Code-barres caméra",
    icon: ScanLine,
    module: "stock",
  },
  {
    href: "/transferts/nouveau",
    label: "Transfert",
    description: "Entre dépôts",
    icon: ArrowLeftRight,
    module: "stock",
  },
  {
    href: "/inventaires",
    label: "Inventaire",
    description: "Contrôle physique",
    icon: ClipboardList,
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"],
    module: "stock",
  },
  {
    href: "/stock/ajustement",
    label: "Ajustement",
    description: "Corriger un solde",
    icon: SlidersHorizontal,
    roles: ["ADMIN", "STOCK_MANAGER"],
    module: "stock",
  },
  {
    href: "/interventions/nouveau",
    label: "Nouvelle intervention",
    description: "Planifier une mission terrain",
    icon: Wrench,
    module: "interventions",
  },
  {
    href: "/ordres-mission",
    label: "Ordres de mission",
    description: "Historique et validation",
    icon: FileCheck2,
    module: "missions",
  },
  {
    href: "/documents",
    label: "Modèles Word",
    description: "Templates & génération",
    icon: FileText,
    module: "documents",
  },
];

const GROUP_META = [
  {
    key: "stock" as const,
    title: "Gestion du stock",
    hint: "Entrées, sorties, transferts — sans mélange avec le terrain",
  },
  {
    key: "interventions" as const,
    title: "Gestion des interventions",
    hint: "Missions terrain, équipes et planning",
  },
  {
    key: "missions" as const,
    title: "Ordres de mission",
    hint: "Documents générés et validation",
  },
  {
    key: "documents" as const,
    title: "Documents",
    hint: "Modèles Word, import Excel, PDF",
  },
];

export function QuickActions({ roles }: { roles: AppRole[] }) {
  const isAdmin = roles.includes("ADMIN");

  return (
    <div className="space-y-5">
      {GROUP_META.map((group) => {
        if (!userHasModuleAccess(roles, group.key)) return null;
        const items = ACTIONS.filter(
          (a) =>
            a.module === group.key &&
            (!a.roles || isAdmin || a.roles.some((r) => roles.includes(r))),
        );
        if (items.length === 0) return null;
        return (
          <section key={group.key} className="space-y-2">
            <div>
              <h2 className="text-sm font-semibold tracking-tight">
                {group.title}
              </h2>
              <p className="text-xs text-muted-foreground">{group.hint}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.href}
                    href={action.href}
                    className={cn(
                      "flex min-h-[4.5rem] flex-col items-start gap-1 rounded-xl border bg-card p-3 text-left touch-manipulation transition-colors hover:bg-muted/60 active:bg-muted",
                    )}
                  >
                    <Icon className="size-5 text-muted-foreground" />
                    <span className="text-sm font-medium leading-tight">
                      {action.label}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {action.description}
                    </span>
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
