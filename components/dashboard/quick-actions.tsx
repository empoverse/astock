import Link from "next/link";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ClipboardList,
  Construction,
  FileText,
  ScanLine,
  SlidersHorizontal,
} from "lucide-react";
import type { AppRole } from "@/types/database";
import { cn } from "@/lib/utils";

type Action = {
  href: string;
  label: string;
  description: string;
  icon: typeof ScanLine;
  roles?: AppRole[];
  disabled?: boolean;
};

const ACTIONS: Action[] = [
  {
    href: "/stock/reception",
    label: "Entrée stock",
    description: "Réception / approvisionnement",
    icon: ArrowDownToLine,
  },
  {
    href: "/stock/sortie",
    label: "Sortie stock",
    description: "Livraison ou consommation",
    icon: ArrowUpFromLine,
  },
  {
    href: "/scan",
    label: "Scanner",
    description: "Code-barres caméra",
    icon: ScanLine,
  },
  {
    href: "/transferts/nouveau",
    label: "Transfert",
    description: "Entre dépôts",
    icon: ArrowLeftRight,
  },
  {
    href: "/inventaires",
    label: "Inventaire",
    description: "Contrôle physique",
    icon: ClipboardList,
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"],
  },
  {
    href: "/stock/ajustement",
    label: "Ajustement",
    description: "Corriger un solde",
    icon: SlidersHorizontal,
    roles: ["ADMIN", "STOCK_MANAGER"],
  },
  {
    href: "/interventions",
    label: "Intervention",
    description: "Bientôt disponible",
    icon: Construction,
    disabled: true,
  },
  {
    href: "/documents",
    label: "Documents",
    description: "Bientôt disponible",
    icon: FileText,
    disabled: true,
  },
];

export function QuickActions({ roles }: { roles: AppRole[] }) {
  const isAdmin = roles.includes("ADMIN");
  const items = ACTIONS.filter(
    (a) => !a.roles || isAdmin || a.roles.some((r) => roles.includes(r)),
  );

  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold tracking-tight">Actions rapides</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((action) => {
          const Icon = action.icon;
          const className = cn(
            "flex min-h-[4.5rem] flex-col items-start gap-1 rounded-xl border bg-card p-3 text-left touch-manipulation transition-colors",
            action.disabled
              ? "cursor-not-allowed opacity-55"
              : "hover:bg-muted/60 active:bg-muted",
          );
          if (action.disabled) {
            return (
              <div key={action.label} className={className} aria-disabled>
                <Icon className="size-5 text-muted-foreground" />
                <span className="text-sm font-medium leading-tight">
                  {action.label}
                </span>
                <span className="text-[11px] text-muted-foreground">
                  {action.description}
                </span>
              </div>
            );
          }
          return (
            <Link key={action.href} href={action.href} className={className}>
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
}
