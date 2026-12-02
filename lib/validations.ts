import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Adresse e-mail invalide"),
  password: z.string().min(6, "Mot de passe trop court"),
});

export const agencySchema = z.object({
  code: z.string().min(2, "Code requis").max(20),
  name: z.string().min(2, "Nom requis"),
  city: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

export const warehouseSchema = z.object({
  code: z.string().min(2, "Code requis").max(20),
  name: z.string().min(2, "Nom requis"),
  warehouse_type: z.enum(["PRIMARY", "AGENCY"]),
  agency_id: z.string().uuid().optional().nullable(),
  address: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

export const categorySchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const marqueSchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const subcategorySchema = z.object({
  category_id: z.string().uuid(),
  code: z.string().min(2).max(20),
  name: z.string().min(2),
  description: z.string().optional().nullable(),
  sort_order: z.coerce.number().int().default(0),
  is_active: z.boolean().default(true),
});

export const articleSchema = z.object({
  ref: z.string().min(2, "Référence requise"),
  designation: z.string().min(2, "Désignation requise"),
  designation_detail: z.string().optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  subcategory_id: z.string().uuid().optional().nullable(),
  marque_id: z.string().uuid().optional().nullable(),
  description: z.string().optional().nullable(),
  unit: z.string().min(1, "Unité requise").default("U"),
  brand: z.string().optional().nullable(),
  manufacturer: z.string().optional().nullable(),
  model: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  tracking_mode: z.enum(["QUANTITY", "SERIALIZED"]),
  technical_specs: z.record(z.string(), z.unknown()).default({}),
  notes: z.string().optional().nullable(),
  min_stock_level: z.coerce.number().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const supplierSchema = z.object({
  code: z.string().min(2).max(20),
  name: z.string().min(2),
  contact_name: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  is_active: z.boolean().default(true),
});

export const receiveItemSchema = z.object({
  article_id: z.string().uuid(),
  condition: z.enum(["NEW", "USED_FUNCTIONAL", "USED_DAMAGED"]),
  quantity: z.coerce.number().positive("Quantité invalide"),
  serial_numbers: z.array(z.string()).optional(),
  barcodes: z.array(z.string()).optional(),
});

export const receivePurchaseSchema = z.object({
  warehouse_id: z.string().uuid(),
  supplier_id: z.string().uuid().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(receiveItemSchema).min(1, "Ajoutez au moins un article"),
});

export const issueStockSchema = z.object({
  warehouse_id: z.string().uuid(),
  reason: z.string().min(2, "Motif requis"),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        article_id: z.string().uuid(),
        condition: z.enum(["NEW", "USED_FUNCTIONAL"]),
        quantity: z.coerce.number().positive(),
        equipment_unit_ids: z.array(z.string().uuid()).optional(),
      }),
    )
    .min(1),
});

export const transferRequestSchema = z.object({
  source_warehouse_id: z.string().uuid(),
  destination_warehouse_id: z.string().uuid(),
  notes: z.string().optional().nullable(),
  items: z
    .array(
      z.object({
        article_id: z.string().uuid(),
        condition: z.enum(["NEW", "USED_FUNCTIONAL", "USED_DAMAGED"]),
        quantity: z.coerce.number().positive(),
      }),
    )
    .min(1),
});

export const adjustStockSchema = z.object({
  warehouse_id: z.string().uuid(),
  article_id: z.string().uuid(),
  condition: z.enum(["NEW", "USED_FUNCTIONAL", "USED_DAMAGED"]),
  new_quantity: z.coerce.number().min(0),
  reason: z.string().min(2, "Motif requis"),
});

export const userCreateSchema = z.object({
  email: z.string().email(),
  full_name: z.string().min(2),
  password: z.string().min(8, "Minimum 8 caractères"),
  phone: z.string().optional().nullable(),
  agency_id: z.string().uuid().optional().nullable(),
  roles: z
    .array(
      z.enum([
        "ADMIN",
        "STOCK_MANAGER",
        "AGENCY_MANAGER",
        "STOCK_OPERATOR",
        "INTERVENTION_MANAGER",
        "FIELD_AGENT",
        "DOCUMENT_MANAGER",
      ]),
    )
    .min(1),
  warehouse_ids: z.array(z.string().uuid()).default([]),
});

export const employeeSchema = z.object({
  matricule: z.string().min(1, "Matricule requis").max(40),
  full_name: z.string().min(2, "Nom requis"),
  job_title: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  agency_id: z.string().uuid().optional().nullable(),
  is_active: z.boolean().default(true),
  notes: z.string().optional().nullable(),
});

export const vehicleSchema = z.object({
  plate_number: z.string().min(2, "Immatriculation requise").max(20),
  label: z.string().min(2, "Libellé requis"),
  vehicle_type: z.string().optional().nullable(),
  agency_id: z.string().uuid().optional().nullable(),
  is_active: z.boolean().default(true),
  notes: z.string().optional().nullable(),
});

export const interventionSchema = z.object({
  title: z.string().min(2, "Titre requis"),
  intervention_date: z.string().min(1, "Date requise"),
  agency_id: z.string().uuid().optional().nullable(),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  destination: z.string().optional().nullable(),
  objective: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  supervisor_employee_id: z.string().uuid().optional().nullable(),
  vehicle_id: z.string().uuid().optional().nullable(),
  employee_ids: z.array(z.string().uuid()).default([]),
  status: z
    .enum(["DRAFT", "PLANNED", "IN_PROGRESS", "COMPLETED", "CANCELLED"])
    .default("DRAFT"),
});

export const documentTemplateMetaSchema = z.object({
  code: z.string().min(2).max(40),
  name: z.string().min(2),
  kind: z.enum(["MISSION_ORDER", "INTERVENTION_REPORT", "OTHER"]).default("MISSION_ORDER"),
  description: z.string().optional().nullable(),
  field_mapping: z.record(z.string(), z.string()).default({}),
  is_active: z.boolean().default(true),
});

export const generateMissionOrdersSchema = z.object({
  intervention_id: z.string().uuid(),
  template_id: z.string().uuid(),
  employee_ids: z.array(z.string().uuid()).optional(),
});
