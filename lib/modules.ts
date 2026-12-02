import type { AppRole } from "@/types/database";

/** Top-level product modules — stock and interventions stay separate. */
export type AppModule =
  | "dashboard"
  | "stock"
  | "interventions"
  | "missions"
  | "documents"
  | "admin";

export const MODULE_LABELS: Record<AppModule, string> = {
  dashboard: "Tableau de bord",
  stock: "Gestion du stock",
  interventions: "Gestion des interventions",
  missions: "Ordres de mission",
  documents: "Documents & communication",
  admin: "Administration",
};

/** Roles that unlock each module (ADMIN always has all). */
export const MODULE_ROLES: Record<AppModule, AppRole[]> = {
  dashboard: [
    "ADMIN",
    "STOCK_MANAGER",
    "AGENCY_MANAGER",
    "STOCK_OPERATOR",
    "INTERVENTION_MANAGER",
    "FIELD_AGENT",
    "DOCUMENT_MANAGER",
  ],
  stock: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"],
  interventions: [
    "ADMIN",
    "AGENCY_MANAGER",
    "INTERVENTION_MANAGER",
    "FIELD_AGENT",
  ],
  missions: [
    "ADMIN",
    "AGENCY_MANAGER",
    "INTERVENTION_MANAGER",
    "DOCUMENT_MANAGER",
  ],
  documents: [
    "ADMIN",
    "AGENCY_MANAGER",
    "INTERVENTION_MANAGER",
    "DOCUMENT_MANAGER",
  ],
  admin: ["ADMIN"],
};

export const STOCK_WRITE_ROLES: AppRole[] = [
  "ADMIN",
  "STOCK_MANAGER",
  "AGENCY_MANAGER",
];

export const INTERVENTION_WRITE_ROLES: AppRole[] = [
  "ADMIN",
  "AGENCY_MANAGER",
  "INTERVENTION_MANAGER",
];

export const DOCUMENT_WRITE_ROLES: AppRole[] = [
  "ADMIN",
  "AGENCY_MANAGER",
  "INTERVENTION_MANAGER",
  "DOCUMENT_MANAGER",
];

export function userHasModuleAccess(
  roles: AppRole[],
  module: AppModule,
): boolean {
  if (roles.includes("ADMIN")) return true;
  return MODULE_ROLES[module].some((r) => roles.includes(r));
}

export function resolveModuleFromPath(pathname: string): AppModule | null {
  if (pathname.startsWith("/tableau-de-bord") || pathname.startsWith("/notifications")) {
    return "dashboard";
  }
  if (
    pathname === "/stock" ||
    pathname.startsWith("/stock/") ||
    pathname.startsWith("/articles") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/marques") ||
    pathname.startsWith("/equipements") ||
    pathname.startsWith("/mouvements") ||
    pathname.startsWith("/transferts") ||
    pathname.startsWith("/inventaires") ||
    pathname.startsWith("/fournisseurs") ||
    pathname.startsWith("/scan") ||
    pathname.startsWith("/rapports")
  ) {
    return "stock";
  }
  if (
    pathname.startsWith("/interventions") ||
    pathname.startsWith("/personnel") ||
    pathname.startsWith("/vehicules") ||
    pathname.startsWith("/planning")
  ) {
    return "interventions";
  }
  if (pathname.startsWith("/ordres-mission")) {
    return "missions";
  }
  if (pathname.startsWith("/documents")) {
    return "documents";
  }
  if (
    pathname.startsWith("/utilisateurs") ||
    pathname.startsWith("/agences") ||
    pathname.startsWith("/parametres")
  ) {
    return "admin";
  }
  return null;
}
