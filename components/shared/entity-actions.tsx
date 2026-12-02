"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Power, Trash2 } from "lucide-react";
import { deleteEntity, setEntityActive } from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Button } from "@/components/ui/button";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type EntityTable =
  | "articles"
  | "categories"
  | "subcategories"
  | "agencies"
  | "warehouses"
  | "suppliers";

const LABELS: Record<EntityTable, string> = {
  articles: "Article",
  categories: "Catégorie",
  subcategories: "Sous-catégorie",
  agencies: "Agence",
  warehouses: "Dépôt",
  suppliers: "Fournisseur",
};

export function EntityActions({
  table,
  id,
  isActive,
  name,
  onEdit,
  showDelete = true,
}: {
  table: EntityTable;
  id: string;
  isActive: boolean;
  name?: string;
  onEdit?: () => void;
  showDelete?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const label = LABELS[table];

  async function toggleActive() {
    setLoading(true);
    try {
      await setEntityActive(table, id, !isActive);
      if (isActive) {
        notifySuccess(`${label} désactivé`, {
          description: name
            ? `"${name}" n'apparaîtra plus dans les listes actives.`
            : undefined,
          next: "Vous pourrez le réactiver à tout moment depuis ce menu.",
        });
      } else {
        notifySuccess(`${label} réactivé`, {
          description: name
            ? `"${name}" est de nouveau disponible.`
            : undefined,
          next: "Il est à nouveau sélectionnable dans les formulaires.",
        });
      }
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Impossible de modifier le statut",
        "Vérifiez vos droits (Admin / Gestionnaire) puis réessayez.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function onDelete() {
    setLoading(true);
    try {
      await deleteEntity(table, id);
      notifySuccess(`${label} supprimé`, {
        description: name ? `"${name}" a été retiré définitivement.` : undefined,
        next: "La liste a été actualisée.",
      });
      setConfirmDelete(false);
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Suppression impossible",
        "Désactivez l'élément s'il est encore utilisé dans le stock ou les articles.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="touch-target"
            aria-label="Actions"
            disabled={loading}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          {onEdit ? (
            <DropdownMenuItem
              onSelect={(e) => {
                e.preventDefault();
                onEdit();
              }}
            >
              <Pencil className="size-4" />
              Modifier
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              void toggleActive();
            }}
          >
            <Power className="size-4" />
            {isActive ? "Désactiver" : "Réactiver"}
          </DropdownMenuItem>
          {showDelete ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={(e) => {
                  e.preventDefault();
                  setConfirmDelete(true);
                }}
              >
                <Trash2 className="size-4" />
                Supprimer
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer {label.toLowerCase()} ?</AlertDialogTitle>
            <AlertDialogDescription>
              {name ? (
                <>
                  « {name} » sera définitivement supprimé. Si des données y sont
                  liées, la suppression sera refusée — désactivez-le alors.
                </>
              ) : (
                <>
                  Cette action est définitive. Si des données y sont liées, la
                  suppression sera refusée.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={loading}
              onClick={(e) => {
                e.preventDefault();
                void onDelete();
              }}
            >
              {loading ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
