export type AppRole =
  | "ADMIN"
  | "STOCK_MANAGER"
  | "AGENCY_MANAGER"
  | "STOCK_OPERATOR"
  | "INTERVENTION_MANAGER"
  | "FIELD_AGENT"
  | "DOCUMENT_MANAGER";

export type WarehouseType = "PRIMARY" | "AGENCY";

export type EquipmentCondition = "NEW" | "USED_FUNCTIONAL" | "USED_DAMAGED";

export type TrackingMode = "QUANTITY" | "SERIALIZED";

export type MovementType =
  | "INITIAL_STOCK"
  | "PURCHASE_RECEIPT"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ISSUE"
  | "RETURN"
  | "DAMAGE"
  | "REPAIR"
  | "ADJUSTMENT"
  | "INVENTORY_CORRECTION";

export type TransferStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "IN_TRANSIT"
  | "PARTIALLY_RECEIVED"
  | "RECEIVED"
  | "REJECTED"
  | "CANCELLED";

export type EquipmentStatus =
  | "IN_STOCK"
  | "RESERVED"
  | "IN_TRANSIT"
  | "ISSUED"
  | "DAMAGED"
  | "DECOMMISSIONED";

export type InventorySessionStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type InterventionPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type InterventionStatus =
  | "DRAFT"
  | "PLANNED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

export type DocumentTemplateKind =
  | "MISSION_ORDER"
  | "INTERVENTION_REPORT"
  | "OTHER";

export type GeneratedDocumentStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "REJECTED";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  is_active: boolean;
  agency_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Agency {
  id: string;
  code: string;
  name: string;
  city: string | null;
  address: string | null;
  phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Warehouse {
  id: string;
  agency_id: string | null;
  code: string;
  name: string;
  warehouse_type: WarehouseType;
  is_active: boolean;
  address: string | null;
  created_at: string;
  updated_at: string;
  agencies?: Agency | null;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface UserWarehouseAccess {
  id: string;
  user_id: string;
  warehouse_id: string;
  can_manage: boolean;
  created_at: string;
  warehouses?: Warehouse;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Marque {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Subcategory {
  id: string;
  category_id: string;
  code: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  categories?: Category;
}

export interface ArticleAttributeDefinition {
  id: string;
  category_id: string | null;
  subcategory_id: string | null;
  key: string;
  label: string;
  data_type: "text" | "number" | "boolean" | "date" | "select";
  options: string[] | null;
  is_required: boolean;
  sort_order: number;
}

export interface Article {
  id: string;
  ref: string;
  designation: string;
  designation_detail: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  marque_id: string | null;
  description: string | null;
  unit: string;
  brand: string | null;
  manufacturer: string | null;
  model: string | null;
  barcode: string | null;
  image_path: string | null;
  tracking_mode: TrackingMode;
  technical_specs: Record<string, unknown>;
  notes: string | null;
  min_stock_level: number;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  categories?: Category | null;
  subcategories?: Subcategory | null;
  marques?: Marque | null;
}

export interface EquipmentUnit {
  id: string;
  article_id: string;
  serial_number: string;
  barcode: string | null;
  condition: EquipmentCondition;
  status: EquipmentStatus;
  warehouse_id: string | null;
  manufacturing_date: string | null;
  acquisition_date: string | null;
  brand: string | null;
  model: string | null;
  technical_attributes: Record<string, unknown>;
  notes: string | null;
  created_at: string;
  updated_at: string;
  articles?: Article;
  warehouses?: Warehouse | null;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

export interface StockBalance {
  id: string;
  warehouse_id: string;
  article_id: string;
  condition: EquipmentCondition;
  quantity: number;
  reserved_quantity: number;
  updated_at: string;
  articles?: Article;
  warehouses?: Warehouse;
}

export interface StockMovement {
  id: string;
  reference: string;
  movement_type: MovementType;
  warehouse_id: string;
  destination_warehouse_id: string | null;
  supplier_id: string | null;
  transfer_request_id: string | null;
  movement_date: string;
  reason: string | null;
  notes: string | null;
  document_path: string | null;
  created_by: string | null;
  is_reversed: boolean;
  reverses_movement_id: string | null;
  created_at: string;
  warehouses?: Warehouse;
  destination_warehouse?: Warehouse | null;
  profiles?: Profile | null;
  stock_movement_items?: StockMovementItem[];
}

export interface StockMovementItem {
  id: string;
  movement_id: string;
  article_id: string;
  equipment_unit_id: string | null;
  condition: EquipmentCondition;
  quantity: number;
  notes: string | null;
  articles?: Article;
}

export interface TransferRequest {
  id: string;
  reference: string;
  source_warehouse_id: string;
  destination_warehouse_id: string;
  status: TransferStatus;
  requested_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  dispatched_by: string | null;
  dispatched_at: string | null;
  received_by: string | null;
  received_at: string | null;
  rejection_reason: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  source_warehouse?: Warehouse;
  destination_warehouse?: Warehouse;
  transfer_items?: TransferItem[];
}

export interface TransferItem {
  id: string;
  transfer_id: string;
  article_id: string;
  condition: EquipmentCondition;
  quantity_requested: number;
  quantity_approved: number;
  quantity_dispatched: number;
  quantity_received: number;
  quantity_damaged: number;
  notes: string | null;
  articles?: Article;
}

export interface InventorySession {
  id: string;
  warehouse_id: string;
  reference: string;
  status: InventorySessionStatus;
  started_by: string | null;
  started_at: string;
  completed_at: string | null;
  notes: string | null;
  warehouses?: Warehouse;
}

export type NotificationKind =
  | "INFO"
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "LOW_STOCK"
  | "TRANSFER"
  | "INTERVENTION"
  | "MOVEMENT";

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  kind?: NotificationKind;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  profiles?: Profile | null;
}

export interface CurrentUser {
  id: string;
  email: string;
  profile: Profile | null;
  roles: AppRole[];
  warehouseAccess: UserWarehouseAccess[];
}

export interface Employee {
  id: string;
  matricule: string;
  full_name: string;
  job_title: string | null;
  phone: string | null;
  email: string | null;
  agency_id: string | null;
  profile_id: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  agencies?: Agency | null;
}

export interface Vehicle {
  id: string;
  plate_number: string;
  label: string;
  vehicle_type: string | null;
  agency_id: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Intervention {
  id: string;
  reference: string;
  title: string;
  intervention_date: string;
  agency_id: string | null;
  priority: InterventionPriority;
  status: InterventionStatus;
  destination: string | null;
  objective: string | null;
  description: string | null;
  notes: string | null;
  supervisor_employee_id: string | null;
  vehicle_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  agencies?: Agency | null;
  vehicles?: Vehicle | null;
  supervisor?: Employee | null;
  intervention_employees?: (InterventionEmployee & { employees?: Employee })[];
}

export interface InterventionEmployee {
  id: string;
  intervention_id: string;
  employee_id: string;
  role_label: string | null;
  created_at: string;
}

export interface DocumentTemplate {
  id: string;
  code: string;
  name: string;
  kind: DocumentTemplateKind;
  description: string | null;
  storage_path: string;
  file_name: string;
  placeholders: string[];
  field_mapping: Record<string, string>;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedDocument {
  id: string;
  reference: string;
  template_id: string;
  intervention_id: string | null;
  employee_id: string | null;
  title: string;
  status: GeneratedDocumentStatus;
  merge_payload: Record<string, unknown>;
  docx_storage_path: string | null;
  pdf_storage_path: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  document_templates?: DocumentTemplate | null;
  employees?: Employee | null;
  interventions?: Intervention | null;
}
