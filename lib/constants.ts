import type {
  AppRole,
  EquipmentCondition,
  EquipmentStatus,
  MovementType,
  TrackingMode,
  TransferStatus,
  WarehouseType,
} from "@/types/database";
// Intervention / document label maps are plain const objects below.

export const APP_NAME = "SRM Pilot";
export const ORG_NAME =
  "Société Régionale Multiservices – Tanger-Tétouan-Al Hoceïma";
export const ORG_SHORT = "SRM-TTA";
export const APP_TAGLINE = "Gestion du stock & opérations terrain";

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: "Administrateur",
  STOCK_MANAGER: "Gestionnaire de stock",
  AGENCY_MANAGER: "Responsable d'agence",
  STOCK_OPERATOR: "Opérateur de stock",
};

export const CONDITION_LABELS: Record<EquipmentCondition, string> = {
  NEW: "Neuf",
  USED_FUNCTIONAL: "Occasion fonctionnel",
  USED_DAMAGED: "Occasion endommagé",
};

export const CONDITION_BADGE_VARIANT: Record<
  EquipmentCondition,
  "default" | "secondary" | "destructive" | "outline"
> = {
  NEW: "default",
  USED_FUNCTIONAL: "secondary",
  USED_DAMAGED: "destructive",
};

export const WAREHOUSE_TYPE_LABELS: Record<WarehouseType, string> = {
  PRIMARY: "Stock principal",
  AGENCY: "Dépôt d'agence",
};

export const TRACKING_MODE_LABELS: Record<TrackingMode, string> = {
  QUANTITY: "Suivi par quantité",
  SERIALIZED: "Suivi individuel (n° de série)",
};

export const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  INITIAL_STOCK: "Stock initial",
  PURCHASE_RECEIPT: "Réception achat",
  TRANSFER_OUT: "Transfert sortant",
  TRANSFER_IN: "Transfert entrant",
  ISSUE: "Sortie / livraison",
  RETURN: "Retour",
  DAMAGE: "Endommagement",
  REPAIR: "Réparation",
  ADJUSTMENT: "Ajustement",
  INVENTORY_CORRECTION: "Correction d'inventaire",
};

export const TRANSFER_STATUS_LABELS: Record<TransferStatus, string> = {
  DRAFT: "Brouillon",
  PENDING_APPROVAL: "En attente d'approbation",
  APPROVED: "Approuvé",
  IN_TRANSIT: "En transit",
  PARTIALLY_RECEIVED: "Partiellement reçu",
  RECEIVED: "Reçu",
  REJECTED: "Rejeté",
  CANCELLED: "Annulé",
};

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  IN_STOCK: "En stock",
  RESERVED: "Réservé",
  IN_TRANSIT: "En transit",
  ISSUED: "Sorti",
  DAMAGED: "Endommagé",
  DECOMMISSIONED: "Réformé",
};

export const INTERVENTION_PRIORITY_LABELS = {
  LOW: "Basse",
  NORMAL: "Normale",
  HIGH: "Haute",
  URGENT: "Urgente",
} as const;

export const INTERVENTION_STATUS_LABELS = {
  DRAFT: "Brouillon",
  PLANNED: "Planifiée",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
} as const;

export const DOCUMENT_TEMPLATE_KIND_LABELS = {
  MISSION_ORDER: "Ordre de mission",
  INTERVENTION_REPORT: "Rapport d'intervention",
  OTHER: "Autre",
} as const;

export const GENERATED_DOCUMENT_STATUS_LABELS = {
  DRAFT: "Brouillon",
  PENDING_APPROVAL: "En attente d'approbation",
  APPROVED: "Approuvé",
  REJECTED: "Rejeté",
} as const;

/** Canonical merge fields for Word templates (docxtemplater: {field_name}). */
export const MERGE_FIELD_CATALOG: {
  key: string;
  label: string;
  group: string;
}[] = [
  { key: "reference_document", label: "Réf. document", group: "Document" },
  { key: "date_generation", label: "Date de génération", group: "Document" },
  { key: "intervention_reference", label: "Réf. intervention", group: "Intervention" },
  { key: "intervention_title", label: "Titre intervention", group: "Intervention" },
  { key: "intervention_date", label: "Date intervention", group: "Intervention" },
  { key: "intervention_priority", label: "Priorité", group: "Intervention" },
  { key: "intervention_status", label: "Statut", group: "Intervention" },
  { key: "destination", label: "Destination", group: "Intervention" },
  { key: "objective", label: "Objectif", group: "Intervention" },
  { key: "description", label: "Description", group: "Intervention" },
  { key: "notes", label: "Notes", group: "Intervention" },
  { key: "agency_code", label: "Code agence", group: "Agence" },
  { key: "agency_name", label: "Nom agence", group: "Agence" },
  { key: "agency_city", label: "Ville agence", group: "Agence" },
  { key: "employee_matricule", label: "Matricule", group: "Agent" },
  { key: "employee_full_name", label: "Nom complet", group: "Agent" },
  { key: "employee_job_title", label: "Fonction", group: "Agent" },
  { key: "employee_phone", label: "Téléphone", group: "Agent" },
  { key: "employee_email", label: "E-mail", group: "Agent" },
  { key: "supervisor_full_name", label: "Nom responsable", group: "Équipe" },
  { key: "supervisor_matricule", label: "Matricule responsable", group: "Équipe" },
  { key: "team_names", label: "Équipe (noms)", group: "Équipe" },
  { key: "team_matricules", label: "Équipe (matricules)", group: "Équipe" },
  { key: "vehicle_plate", label: "Immatriculation", group: "Véhicule" },
  { key: "vehicle_label", label: "Véhicule", group: "Véhicule" },
  { key: "org_name", label: "Organisme", group: "Organisation" },
  { key: "org_short", label: "Sigle organisme", group: "Organisation" },
];

export const NAV_ITEMS = [
  {
    title: "Tableau de bord",
    href: "/tableau-de-bord",
    icon: "LayoutDashboard",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Gestion du stock",
    href: "/stock",
    icon: "Package",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Interventions",
    href: "/interventions",
    icon: "ClipboardList",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Documents",
    href: "/documents",
    icon: "FileText",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Articles",
    href: "/articles",
    icon: "Boxes",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Catégories",
    href: "/categories",
    icon: "Tags",
    roles: ["ADMIN", "STOCK_MANAGER"] as AppRole[],
  },
  {
    title: "Équipements",
    href: "/equipements",
    icon: "Cpu",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Mouvements",
    href: "/mouvements",
    icon: "ArrowLeftRight",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Transferts",
    href: "/transferts",
    icon: "Truck",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"] as AppRole[],
  },
  {
    title: "Agences et dépôts",
    href: "/agences",
    icon: "Building2",
    roles: ["ADMIN", "STOCK_MANAGER"] as AppRole[],
  },
  {
    title: "Fournisseurs",
    href: "/fournisseurs",
    icon: "Factory",
    roles: ["ADMIN", "STOCK_MANAGER"] as AppRole[],
  },
  {
    title: "Inventaires",
    href: "/inventaires",
    icon: "ClipboardList",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"] as AppRole[],
  },
  {
    title: "Rapports",
    href: "/rapports",
    icon: "FileBarChart",
    roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"] as AppRole[],
  },
  {
    title: "Utilisateurs",
    href: "/utilisateurs",
    icon: "Users",
    roles: ["ADMIN"] as AppRole[],
  },
  {
    title: "Paramètres",
    href: "/parametres",
    icon: "Settings",
    roles: ["ADMIN"] as AppRole[],
  },
] as const;
