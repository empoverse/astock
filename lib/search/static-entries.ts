import { NAV_SECTIONS } from "@/lib/constants";
import type { AppRole } from "@/types/database";

export type SearchEntry = {
  id: string;
  title: string;
  href: string;
  group: string;
  keywords: string[];
  roles: AppRole[];
};

/** Extra actions / options beyond sidebar pages. */
const ACTION_ENTRIES: SearchEntry[] = [
  {
    id: "action-reception",
    title: "Entrée stock / réception",
    href: "/stock/reception",
    group: "Actions stock",
    keywords: ["entrée", "reception", "achat", "approvisionnement"],
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"],
  },
  {
    id: "action-sortie",
    title: "Sortie stock",
    href: "/stock/sortie",
    group: "Actions stock",
    keywords: ["sortie", "livraison", "consommation", "issue"],
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"],
  },
  {
    id: "action-ajustement",
    title: "Ajustement de stock",
    href: "/stock/ajustement",
    group: "Actions stock",
    keywords: ["ajustement", "correction", "inventaire"],
    roles: ["ADMIN", "STOCK_MANAGER"],
  },
  {
    id: "action-scan",
    title: "Scanner un code-barres",
    href: "/scan",
    group: "Actions stock",
    keywords: ["scan", "barcode", "code-barres", "caméra"],
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"],
  },
  {
    id: "action-transfert-new",
    title: "Nouveau transfert",
    href: "/transferts/nouveau",
    group: "Actions stock",
    keywords: ["transfert", "dépôt", "agence"],
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"],
  },
  {
    id: "action-article-new",
    title: "Nouvel article",
    href: "/articles/nouveau",
    group: "Actions stock",
    keywords: ["article", "créer", "catalogue", "référence"],
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"],
  },
  {
    id: "action-intervention-new",
    title: "Nouvelle intervention",
    href: "/interventions/nouveau",
    group: "Actions interventions",
    keywords: ["intervention", "mission", "terrain", "créer"],
    roles: [
      "ADMIN",
      "AGENCY_MANAGER",
      "INTERVENTION_MANAGER",
      "FIELD_AGENT",
    ],
  },
  {
    id: "action-ordres",
    title: "Ordres de mission",
    href: "/ordres-mission",
    group: "Actions interventions",
    keywords: ["ordre", "mission", "document", "word", "pdf"],
    roles: [
      "ADMIN",
      "AGENCY_MANAGER",
      "INTERVENTION_MANAGER",
      "DOCUMENT_MANAGER",
    ],
  },
  {
    id: "action-profil",
    title: "Mon profil",
    href: "/profil",
    group: "Compte",
    keywords: ["profil", "compte", "utilisateur"],
    roles: [
      "ADMIN",
      "STOCK_MANAGER",
      "AGENCY_MANAGER",
      "STOCK_OPERATOR",
      "INTERVENTION_MANAGER",
      "FIELD_AGENT",
      "DOCUMENT_MANAGER",
    ],
  },
];

function canAccess(roles: AppRole[], allowed: AppRole[]) {
  if (roles.includes("ADMIN")) return true;
  return allowed.some((r) => roles.includes(r));
}

export function getStaticSearchEntries(roles: AppRole[]): SearchEntry[] {
  const pages: SearchEntry[] = NAV_SECTIONS.flatMap((section) =>
    section.items
      .filter((item) => canAccess(roles, item.roles))
      .map((item) => ({
        id: `page-${item.href}`,
        title: item.title,
        href: item.href,
        group: section.label,
        keywords: [section.label, item.title, item.href],
        roles: item.roles,
      })),
  );

  const actions = ACTION_ENTRIES.filter((a) => canAccess(roles, a.roles));

  // Deduplicate by href (prefer first = page nav)
  const seen = new Set<string>();
  const out: SearchEntry[] = [];
  for (const entry of [...pages, ...actions]) {
    if (seen.has(entry.href)) continue;
    seen.add(entry.href);
    out.push(entry);
  }
  return out;
}
