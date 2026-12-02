import type { TrackingMode } from "@/types/database";

export type ArticleOption = {
  id: string;
  ref: string;
  designation: string;
  unit: string;
  tracking_mode: TrackingMode;
  barcode: string | null;
};

export type WarehouseOption = {
  id: string;
  code: string;
  name: string;
};

export type SupplierOption = {
  id: string;
  code: string;
  name: string;
};