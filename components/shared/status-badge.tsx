import { Badge } from "@/components/ui/badge";
import {
  CONDITION_BADGE_VARIANT,
  CONDITION_LABELS,
  EQUIPMENT_STATUS_LABELS,
  MOVEMENT_TYPE_LABELS,
  TRANSFER_STATUS_LABELS,
} from "@/lib/constants";
import type {
  EquipmentCondition,
  EquipmentStatus,
  MovementType,
  TransferStatus,
} from "@/types/database";

export function ConditionBadge({ condition }: { condition: EquipmentCondition }) {
  return (
    <Badge variant={CONDITION_BADGE_VARIANT[condition]}>
      {CONDITION_LABELS[condition]}
    </Badge>
  );
}

const TRANSFER_VARIANTS: Record<
  TransferStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  DRAFT: "outline",
  PENDING_APPROVAL: "secondary",
  APPROVED: "default",
  IN_TRANSIT: "default",
  PARTIALLY_RECEIVED: "secondary",
  RECEIVED: "default",
  REJECTED: "destructive",
  CANCELLED: "outline",
};

export function TransferStatusBadge({ status }: { status: TransferStatus }) {
  return (
    <Badge variant={TRANSFER_VARIANTS[status]}>
      {TRANSFER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function MovementTypeBadge({ type }: { type: MovementType }) {
  return <Badge variant="outline">{MOVEMENT_TYPE_LABELS[type]}</Badge>;
}

const EQUIPMENT_STATUS_VARIANTS: Record<
  EquipmentStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  IN_STOCK: "default",
  RESERVED: "secondary",
  IN_TRANSIT: "secondary",
  ISSUED: "outline",
  DAMAGED: "destructive",
  DECOMMISSIONED: "outline",
};

export function EquipmentStatusBadge({ status }: { status: EquipmentStatus }) {
  return (
    <Badge variant={EQUIPMENT_STATUS_VARIANTS[status]}>
      {EQUIPMENT_STATUS_LABELS[status]}
    </Badge>
  );
}
