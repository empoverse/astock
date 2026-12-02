"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { upsertAgency, upsertWarehouse } from "@/lib/actions/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function AgencyForms({
  agencies,
}: {
  agencies: Array<{ id: string; name: string; code: string }>;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"agency" | "warehouse" | null>(null);

  async function onAgency(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading("agency");
    try {
      await upsertAgency({
        code: String(fd.get("code")),
        name: String(fd.get("name")),
        city: String(fd.get("city") || "") || null,
        address: String(fd.get("address") || "") || null,
        phone: String(fd.get("phone") || "") || null,
        is_active: true,
      });
      toast.success("Agence enregistrée");
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(null);
    }
  }

  async function onWarehouse(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const type = String(fd.get("warehouse_type")) as "PRIMARY" | "AGENCY";
    setLoading("warehouse");
    try {
      await upsertWarehouse({
        code: String(fd.get("code")),
        name: String(fd.get("name")),
        warehouse_type: type,
        agency_id:
          type === "AGENCY"
            ? String(fd.get("agency_id") || "") || null
            : null,
        address: String(fd.get("address") || "") || null,
        is_active: true,
      });
      toast.success("Dépôt enregistré");
      (e.target as HTMLFormElement).reset();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nouvelle agence</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={onAgency}>
            <div className="space-y-2">
              <Label htmlFor="a-code">Code</Label>
              <Input id="a-code" name="code" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="a-name">Nom</Label>
              <Input id="a-name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="a-city">Ville</Label>
              <Input id="a-city" name="city" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="a-phone">Téléphone</Label>
              <Input id="a-phone" name="phone" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="a-address">Adresse</Label>
              <Input id="a-address" name="address" />
            </div>
            <Button type="submit" disabled={loading === "agency"}>
              Enregistrer l&apos;agence
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nouveau dépôt</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={onWarehouse}>
            <div className="space-y-2">
              <Label htmlFor="w-code">Code</Label>
              <Input id="w-code" name="code" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="w-name">Nom</Label>
              <Input id="w-name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="w-type">Type</Label>
              <select
                id="w-type"
                name="warehouse_type"
                className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                defaultValue="AGENCY"
              >
                <option value="PRIMARY">Stock principal</option>
                <option value="AGENCY">Dépôt d&apos;agence</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="w-agency">Agence</Label>
              <select
                id="w-agency"
                name="agency_id"
                className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                defaultValue=""
              >
                <option value="">Aucune (principal)</option>
                {agencies.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} — {a.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="w-address">Adresse</Label>
              <Input id="w-address" name="address" />
            </div>
            <Button type="submit" disabled={loading === "warehouse"}>
              Enregistrer le dépôt
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
