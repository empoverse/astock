"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { z } from "zod";
import { Plus } from "lucide-react";
import { supplierSchema } from "@/lib/validations";
import { upsertSupplier } from "@/lib/actions/catalog";
import type { Supplier } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SupplierValues = z.infer<typeof supplierSchema>;

export function SupplierManager({ suppliers }: { suppliers: Supplier[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const form = useForm<SupplierValues>({
    resolver: zodResolver(supplierSchema) as Resolver<SupplierValues>,
    defaultValues: {
      code: "",
      name: "",
      contact_name: "",
      email: "",
      phone: "",
      address: "",
      notes: "",
      is_active: true,
    },
  });

  function loadSupplier(supplier?: Supplier) {
    if (supplier) {
      setEditingId(supplier.id);
      form.reset({
        code: supplier.code,
        name: supplier.name,
        contact_name: supplier.contact_name ?? "",
        email: supplier.email ?? "",
        phone: supplier.phone ?? "",
        address: supplier.address ?? "",
        notes: supplier.notes ?? "",
        is_active: supplier.is_active,
      });
    } else {
      setEditingId(null);
      form.reset({
        code: "",
        name: "",
        contact_name: "",
        email: "",
        phone: "",
        address: "",
        notes: "",
        is_active: true,
      });
    }
  }

  async function onSubmit(values: SupplierValues) {
    try {
      await upsertSupplier(values, editingId ?? undefined);
      toast.success("Fournisseur enregistré");
      setOpen(false);
      loadSupplier();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur");
    }
  }

  return (
    <div className="space-y-4">
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) loadSupplier();
        }}
      >
        <DialogTrigger asChild>
          <Button onClick={() => loadSupplier()}>
            <Plus className="size-4" />
            Nouveau fournisseur
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Modifier le fournisseur" : "Nouveau fournisseur"}
            </DialogTitle>
          </DialogHeader>
          <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sup-code">Code</Label>
                <Input id="sup-code" {...form.register("code")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sup-contact">Contact</Label>
                <Input
                  id="sup-contact"
                  {...form.register("contact_name")}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sup-name">Raison sociale</Label>
              <Input id="sup-name" {...form.register("name")} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="sup-email">E-mail</Label>
                <Input id="sup-email" type="email" {...form.register("email")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sup-phone">Téléphone</Label>
                <Input id="sup-phone" {...form.register("phone")} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sup-address">Adresse</Label>
              <Input id="sup-address" {...form.register("address")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="sup-notes">Notes</Label>
              <Textarea id="sup-notes" rows={2} {...form.register("notes")} />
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
            <TableHead>Contact</TableHead>
            <TableHead>E-mail</TableHead>
            <TableHead>Actif</TableHead>
            <TableHead className="w-[100px]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {suppliers.map((supplier) => (
            <TableRow key={supplier.id}>
              <TableCell className="font-medium">{supplier.code}</TableCell>
              <TableCell>{supplier.name}</TableCell>
              <TableCell>{supplier.contact_name ?? "—"}</TableCell>
              <TableCell>{supplier.email ?? "—"}</TableCell>
              <TableCell>
                <Badge variant={supplier.is_active ? "default" : "secondary"}>
                  {supplier.is_active ? "Oui" : "Non"}
                </Badge>
              </TableCell>
              <TableCell>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    loadSupplier(supplier);
                    setOpen(true);
                  }}
                >
                  Modifier
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}