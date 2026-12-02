"use client";

import Link from "next/link";
import { CONDITION_LABELS } from "@/lib/constants";
import type { EquipmentCondition } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ArticleOption, WarehouseOption } from "./types";

export function StockFilters({
  warehouses,
  articles,
  warehouseId,
  condition,
  articleId,
}: {
  warehouses: WarehouseOption[];
  articles: ArticleOption[];
  warehouseId?: string;
  condition?: string;
  articleId?: string;
}) {
  const conditions = Object.entries(CONDITION_LABELS) as [
    EquipmentCondition,
    string,
  ][];

  return (
    <form
      action="/stock"
      method="get"
      className="mb-4 grid grid-cols-1 gap-3 rounded-lg border bg-card p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto_auto] lg:items-end"
    >
      <div className="grid gap-1.5">
        <Label htmlFor="warehouse_id">Dépôt</Label>
        <Select name="warehouse_id" defaultValue={warehouseId ?? "all"}>
          <SelectTrigger id="warehouse_id" className="h-11 w-full md:h-9">
            <SelectValue placeholder="Tous les dépôts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les dépôts</SelectItem>
            {warehouses.map((w) => (
              <SelectItem key={w.id} value={w.id}>
                {w.code} — {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="condition">État</Label>
        <Select name="condition" defaultValue={condition ?? "all"}>
          <SelectTrigger id="condition" className="h-11 w-full md:h-9">
            <SelectValue placeholder="Tous les états" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les états</SelectItem>
            {conditions.map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5 sm:col-span-2 lg:col-span-1">
        <Label htmlFor="article_id">Article</Label>
        <Select name="article_id" defaultValue={articleId ?? "all"}>
          <SelectTrigger id="article_id" className="h-11 w-full md:h-9">
            <SelectValue placeholder="Tous les articles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les articles</SelectItem>
            {articles.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.ref} — {a.designation}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" variant="secondary" className="h-11 w-full md:h-9 lg:w-auto">
        Filtrer
      </Button>
      {(warehouseId || condition || articleId) && (
        <Button variant="ghost" className="h-11 w-full md:h-9 lg:w-auto" asChild>
          <Link href="/stock">Réinitialiser</Link>
        </Button>
      )}
    </form>
  );
}