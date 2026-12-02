"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ReportDownloadForm({
  warehouses,
}: {
  warehouses: Array<{ id: string; name: string; code: string }>;
}) {
  const [warehouseId, setWarehouseId] = useState<string>("all");
  const [condition, setCondition] = useState<string>("all");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    if (warehouseId !== "all") params.set("warehouse_id", warehouseId);
    if (condition !== "all") params.set("condition", condition);
    return params.toString();
  }, [warehouseId, condition]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Export personnalisé</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label>Dépôt</Label>
          <Select value={warehouseId} onValueChange={setWarehouseId}>
            <SelectTrigger>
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
        <div className="space-y-2">
          <Label>État</Label>
          <Select value={condition} onValueChange={setCondition}>
            <SelectTrigger>
              <SelectValue placeholder="Tous les états" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les états</SelectItem>
              <SelectItem value="NEW">Neuf</SelectItem>
              <SelectItem value="USED_FUNCTIONAL">Occasion fonctionnel</SelectItem>
              <SelectItem value="USED_DAMAGED">Occasion endommagé</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-end gap-2">
          <Button asChild>
            <a href={`/api/reports/stock?format=xlsx${query ? `&${query}` : ""}`}>
              Excel
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/api/reports/stock?format=pdf${query ? `&${query}` : ""}`}>
              PDF
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
