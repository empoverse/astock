"use client";

import Link from "next/link";
import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EquipmentCondition } from "@/types/database";

export function StockRowActions({
  warehouseId,
  articleId,
  condition,
}: {
  warehouseId: string;
  articleId: string;
  condition: EquipmentCondition;
}) {
  const qs = new URLSearchParams({
    warehouse_id: warehouseId,
    article_id: articleId,
    condition,
  }).toString();

  return (
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:justify-end">
      <Button size="sm" variant="outline" className="h-10 sm:h-8" asChild>
        <Link href={`/stock/reception?${qs}`}>
          <ArrowDownToLine className="size-3.5" />
          Entrée
        </Link>
      </Button>
      <Button size="sm" variant="outline" className="h-10 sm:h-8" asChild>
        <Link href={`/stock/sortie?${qs}`}>
          <ArrowUpFromLine className="size-3.5" />
          Sortie
        </Link>
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="col-span-2 h-10 sm:col-span-1 sm:h-8"
        asChild
      >
        <Link href={`/stock/ajustement?${qs}`}>
          <SlidersHorizontal className="size-3.5" />
          Ajuster
        </Link>
      </Button>
    </div>
  );
}
