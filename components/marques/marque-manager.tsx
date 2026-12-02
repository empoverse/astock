"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { marqueSchema } from "@/lib/validations";
import { deleteEntity, upsertMarque } from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { Marque } from "@/types/database";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type MarqueValues = z.infer<typeof marqueSchema>;

export function MarqueManager({ marques }: { marques: Marque[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Marque | null>(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm<MarqueValues>({
    resolver: zodResolver(marqueSchema) as Resolver<MarqueValues>,
    defaultValues: {
      code: "",
      name: "",
      description: "",
      sort_order: 0,
      is_active: true,
    },
  });

  function load(marque?: Marque) {
    if (marque) {
      setEditingId(marque.id);
      form.reset({
        code: marque.code,
        name: marque.name,
        description: marque.description ?? "",
        sort_order: marque.sort_order,
        is_active: marque.is_active,
      });
    } else {
      setEditingId(null);
      form.reset({
        code: "",
        name: "",
        description: "",
        sort_order: marques.length + 1,
        is_active: true,
      });
    }
  }

  async function onSubmit(values: MarqueValues) {
    try {
      await upsertMarque(values, editingId ?? undefined);
      notifySuccess(editingId ? "Marque mise à jour" : "Marque créée");
      setOpen(false);
      router.refresh();
    } catch (err) {
      notifyError(err, "Enregistrement impossible");
    }
  }

  async function onDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEntity("marques", deleteTarget.id);
      notifySuccess("Marque supprimée");
      setDeleteTarget(null);
      router.refresh();
    } catch (err) {
      notifyError(err, "Suppression impossible");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setEditingId(null);
          }}
        >
          <DialogTrigger asChild>
            <Button
              onClick={() => {
                load();
                setOpen(true);
              }}
            >
              <Plus />
              Nouvelle marque
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingId ? "Modifier la marque" : "Nouvelle marque"}
              </DialogTitle>
              <DialogDescription>
                Les marques sont liées aux articles comme les catégories.
              </DialogDescription>
            </DialogHeader>
            <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-2">
                <Label htmlFor="code">Code</Label>
                <Input id="code" {...form.register("code")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Nom</Label>
                <Input id="name" {...form.register("name")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input id="description" {...form.register("description")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sort_order">Ordre</Label>
                <Input
                  id="sort_order"
                  type="number"
                  {...form.register("sort_order")}
                />
              </div>
              <DialogFooter>
                <Button type="submit">Enregistrer</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <ul className="divide-y rounded-xl border">
        {marques.length === 0 ? (
          <li className="px-3 py-8 text-center text-sm text-muted-foreground">
            Aucune marque. Créez-en une pour l&apos;associer aux articles.
          </li>
        ) : (
          marques.map((m) => (
            <li
              key={m.id}
              className="flex items-center justify-between gap-3 px-3 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{m.name}</span>
                  <Badge variant="outline">{m.code}</Badge>
                  {!m.is_active ? (
                    <Badge variant="secondary">Inactive</Badge>
                  ) : null}
                </div>
                {m.description ? (
                  <p className="text-xs text-muted-foreground">{m.description}</p>
                ) : null}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    load(m);
                    setOpen(true);
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setDeleteTarget(m)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))
        )}
      </ul>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(next) => {
          if (!next) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer la marque ?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `« ${deleteTarget.name} » sera détachée des articles liés.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => void onDelete()} disabled={deleting}>
              {deleting ? "…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
