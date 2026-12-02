"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Plus } from "lucide-react";
import { agencySchema, warehouseSchema } from "@/lib/validations";
import { upsertAgency, upsertWarehouse } from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import { WAREHOUSE_TYPE_LABELS } from "@/lib/constants";
import type { Agency, Warehouse, WarehouseType } from "@/types/database";
import { EntityActions } from "@/components/shared/entity-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AgencyValues = z.infer<typeof agencySchema>;
type WarehouseValues = z.infer<typeof warehouseSchema>;

export function AgencyWarehouseManager({
  agencies,
  warehouses,
}: {
  agencies: Agency[];
  warehouses: (Warehouse & { agencies?: Agency | null })[];
}) {
  const router = useRouter();
  const [agencyDialog, setAgencyDialog] = useState(false);
  const [warehouseDialog, setWarehouseDialog] = useState(false);
  const [editingAgencyId, setEditingAgencyId] = useState<string | null>(null);
  const [editingWarehouseId, setEditingWarehouseId] = useState<string | null>(
    null,
  );

  const agencyForm = useForm<AgencyValues>({
    resolver: zodResolver(agencySchema) as Resolver<AgencyValues>,
    defaultValues: {
      code: "",
      name: "",
      city: "",
      address: "",
      phone: "",
      is_active: true,
    },
  });

  const warehouseForm = useForm<WarehouseValues>({
    resolver: zodResolver(warehouseSchema) as Resolver<WarehouseValues>,
    defaultValues: {
      code: "",
      name: "",
      warehouse_type: "PRIMARY",
      agency_id: null,
      address: "",
      is_active: true,
    },
  });

  function resetAgencyForm(agency?: Agency) {
    if (agency) {
      setEditingAgencyId(agency.id);
      agencyForm.reset({
        code: agency.code,
        name: agency.name,
        city: agency.city ?? "",
        address: agency.address ?? "",
        phone: agency.phone ?? "",
        is_active: agency.is_active,
      });
    } else {
      setEditingAgencyId(null);
      agencyForm.reset({
        code: "",
        name: "",
        city: "",
        address: "",
        phone: "",
        is_active: true,
      });
    }
  }

  function resetWarehouseForm(warehouse?: Warehouse) {
    if (warehouse) {
      setEditingWarehouseId(warehouse.id);
      warehouseForm.reset({
        code: warehouse.code,
        name: warehouse.name,
        warehouse_type: warehouse.warehouse_type,
        agency_id: warehouse.agency_id,
        address: warehouse.address ?? "",
        is_active: warehouse.is_active,
      });
    } else {
      setEditingWarehouseId(null);
      warehouseForm.reset({
        code: "",
        name: "",
        warehouse_type: "PRIMARY",
        agency_id: null,
        address: "",
        is_active: true,
      });
    }
  }

  async function onAgencySubmit(values: AgencyValues) {
    try {
      await upsertAgency(values, editingAgencyId ?? undefined);
      notifySuccess(editingAgencyId ? "Agence mise à jour" : "Agence créée", {
        description: `"${values.name}" est enregistrée.`,
        next: "Créez un dépôt d'agence dans l'onglet Dépôts si besoin.",
      });
      setAgencyDialog(false);
      resetAgencyForm();
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Enregistrement impossible",
        "Vérifiez que le code agence est unique.",
      );
    }
  }

  async function onWarehouseSubmit(values: WarehouseValues) {
    try {
      await upsertWarehouse(values, editingWarehouseId ?? undefined);
      notifySuccess(editingWarehouseId ? "Dépôt mis à jour" : "Dépôt créé", {
        description: `"${values.name}" est prêt pour le stock.`,
        next: "Attribuez des accès dépôt aux utilisateurs si nécessaire.",
      });
      setWarehouseDialog(false);
      resetWarehouseForm();
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Enregistrement impossible",
        "Vérifiez le code dépôt et le type (principal / agence).",
      );
    }
  }

  return (
    <Tabs defaultValue="agences">
      <TabsList>
        <TabsTrigger value="agences">Agences</TabsTrigger>
        <TabsTrigger value="depots">Dépôts</TabsTrigger>
      </TabsList>

      <TabsContent value="agences" className="space-y-4 pt-4">
        <Dialog
          open={agencyDialog}
          onOpenChange={(open) => {
            setAgencyDialog(open);
            if (!open) resetAgencyForm();
          }}
        >
          <DialogTrigger asChild>
            <Button onClick={() => resetAgencyForm()}>
              <Plus className="size-4" />
              Nouvelle agence
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingAgencyId ? "Modifier l'agence" : "Nouvelle agence"}
              </DialogTitle>
              <DialogDescription>
                Les agences regroupent les dépôts locaux et les utilisateurs
                rattachés.
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={agencyForm.handleSubmit(onAgencySubmit)}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="agency-code">Code</Label>
                  <Input
                    id="agency-code"
                    {...agencyForm.register("code")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="agency-city">Ville</Label>
                  <Input id="agency-city" {...agencyForm.register("city")} />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="agency-name">Nom</Label>
                <Input id="agency-name" {...agencyForm.register("name")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agency-address">Adresse</Label>
                <Input
                  id="agency-address"
                  {...agencyForm.register("address")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="agency-phone">Téléphone</Label>
                <Input id="agency-phone" {...agencyForm.register("phone")} />
              </div>
              <Button type="submit">Enregistrer</Button>
            </form>
          </DialogContent>
        </Dialog>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Ville</TableHead>
              <TableHead>Actif</TableHead>
              <TableHead className="w-[72px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {agencies.map((agency) => (
              <TableRow key={agency.id}>
                <TableCell className="font-medium">{agency.code}</TableCell>
                <TableCell>{agency.name}</TableCell>
                <TableCell>{agency.city ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={agency.is_active ? "default" : "secondary"}>
                    {agency.is_active ? "Oui" : "Non"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <EntityActions
                    table="agencies"
                    id={agency.id}
                    isActive={agency.is_active}
                    name={agency.name}
                    onEdit={() => {
                      resetAgencyForm(agency);
                      setAgencyDialog(true);
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>

      <TabsContent value="depots" className="space-y-4 pt-4">
        <Dialog
          open={warehouseDialog}
          onOpenChange={(open) => {
            setWarehouseDialog(open);
            if (!open) resetWarehouseForm();
          }}
        >
          <DialogTrigger asChild>
            <Button onClick={() => resetWarehouseForm()}>
              <Plus className="size-4" />
              Nouveau dépôt
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingWarehouseId ? "Modifier le dépôt" : "Nouveau dépôt"}
              </DialogTitle>
              <DialogDescription>
                Les dépôts portent les soldes stock et les mouvements.
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={warehouseForm.handleSubmit(onWarehouseSubmit)}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="wh-code">Code</Label>
                  <Input id="wh-code" {...warehouseForm.register("code")} />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select
                    value={warehouseForm.watch("warehouse_type")}
                    onValueChange={(value) =>
                      warehouseForm.setValue(
                        "warehouse_type",
                        value as WarehouseType,
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(WAREHOUSE_TYPE_LABELS) as WarehouseType[]).map(
                        (type) => (
                          <SelectItem key={type} value={type}>
                            {WAREHOUSE_TYPE_LABELS[type]}
                          </SelectItem>
                        ),
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="wh-name">Nom</Label>
                <Input id="wh-name" {...warehouseForm.register("name")} />
              </div>
              <div className="space-y-2">
                <Label>Agence (si dépôt d'agence)</Label>
                <Select
                  value={warehouseForm.watch("agency_id") ?? "none"}
                  onValueChange={(value) =>
                    warehouseForm.setValue(
                      "agency_id",
                      value === "none" ? null : value,
                    )
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Optionnel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Aucune —</SelectItem>
                    {agencies.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="wh-address">Adresse</Label>
                <Input id="wh-address" {...warehouseForm.register("address")} />
              </div>
              <Button type="submit">Enregistrer</Button>
            </form>
          </DialogContent>
        </Dialog>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Nom</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Agence</TableHead>
              <TableHead>Actif</TableHead>
              <TableHead className="w-[72px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {warehouses.map((warehouse) => (
              <TableRow key={warehouse.id}>
                <TableCell className="font-medium">{warehouse.code}</TableCell>
                <TableCell>{warehouse.name}</TableCell>
                <TableCell>
                  <Badge variant="outline">
                    {WAREHOUSE_TYPE_LABELS[warehouse.warehouse_type]}
                  </Badge>
                </TableCell>
                <TableCell>
                  {warehouse.agencies?.name ??
                    agencies.find((a) => a.id === warehouse.agency_id)?.name ??
                    "—"}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={warehouse.is_active ? "default" : "secondary"}
                  >
                    {warehouse.is_active ? "Oui" : "Non"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <EntityActions
                    table="warehouses"
                    id={warehouse.id}
                    isActive={warehouse.is_active}
                    name={warehouse.name}
                    onEdit={() => {
                      resetWarehouseForm(warehouse);
                      setWarehouseDialog(true);
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
    </Tabs>
  );
}