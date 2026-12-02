"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUserAction } from "@/lib/actions/users";
import { notifyError, notifySuccess } from "@/lib/notify";
import { ROLE_LABELS, ROLE_MODULE_GROUPS } from "@/lib/constants";
import type { AppRole } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

export function CreateUserDialog({
  agencies,
  warehouses,
}: {
  agencies: Array<{ id: string; name: string; code: string }>;
  warehouses: Array<{ id: string; name: string; code: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roles, setRoles] = useState<AppRole[]>(["STOCK_OPERATOR"]);
  const [warehouseIds, setWarehouseIds] = useState<string[]>([]);

  const needsWarehouses = roles.some((r) =>
    ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER", "STOCK_OPERATOR"].includes(r),
  );

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await createUserAction({
        email: String(fd.get("email")),
        full_name: String(fd.get("full_name")),
        password: String(fd.get("password")),
        phone: String(fd.get("phone") || "") || null,
        agency_id: String(fd.get("agency_id") || "") || null,
        roles,
        warehouse_ids: needsWarehouses ? warehouseIds : [],
      });
      notifySuccess("Utilisateur créé", {
        description: "Le compte est actif et peut se connecter immédiatement.",
        next: "Communiquez l'e-mail et le mot de passe temporaire à l'utilisateur.",
      });
      setOpen(false);
      router.refresh();
    } catch (err) {
      notifyError(
        err,
        "Création impossible",
        "Vérifiez que l'e-mail n'existe pas déjà et que le mot de passe fait 8 caractères min.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Nouvel utilisateur</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Créer un utilisateur</DialogTitle>
          <DialogDescription>
            Attribuez les modules indépendamment : stock, interventions,
            documents / missions, ou administration.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-2">
            <Label htmlFor="full_name">Nom complet</Label>
            <Input id="full_name" name="full_name" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-mail</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Mot de passe temporaire</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={8}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Téléphone</Label>
            <Input id="phone" name="phone" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="agency_id">Agence</Label>
            <select
              id="agency_id"
              name="agency_id"
              className="native-select"
              defaultValue=""
            >
              <option value="">Aucune</option>
              {agencies.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} — {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-3">
            <Label>Modules / rôles</Label>
            {ROLE_MODULE_GROUPS.map((group) => (
              <div key={group.module} className="space-y-2 rounded-lg border p-3">
                <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.module}
                </p>
                {group.roles.map((role) => (
                  <label key={role} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={roles.includes(role)}
                      onCheckedChange={(checked) => {
                        setRoles((prev) =>
                          checked
                            ? [...prev, role]
                            : prev.filter((r) => r !== role),
                        );
                      }}
                    />
                    {ROLE_LABELS[role]}
                  </label>
                ))}
              </div>
            ))}
          </div>
          {needsWarehouses ? (
            <div className="space-y-2">
              <Label>Accès dépôts (module stock)</Label>
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-md border p-3">
                {warehouses.map((w) => (
                  <label key={w.id} className="flex items-center gap-2 text-sm">
                    <Checkbox
                      checked={warehouseIds.includes(w.id)}
                      onCheckedChange={(checked) => {
                        setWarehouseIds((prev) =>
                          checked
                            ? [...prev, w.id]
                            : prev.filter((id) => id !== w.id),
                        );
                      }}
                    />
                    {w.code} — {w.name}
                  </label>
                ))}
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="submit" disabled={loading || roles.length === 0}>
              {loading ? "Création…" : "Créer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
