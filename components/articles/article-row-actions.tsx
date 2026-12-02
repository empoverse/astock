"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

export function ArticleRowActions({
  id,
  designation,
  isActive,
}: {
  id: string;
  designation: string;
  isActive: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function toggleActive() {
    setLoading(true);
    try {
      await setEntityActive("articles", id, !isActive);
      if (isActive) {
        notifySuccess("Article désactivé", {
          description: `"${designation}" n'est plus proposé dans les mouvements.`,
          next: "Réactivez-le depuis ce menu si vous devez le réutiliser.",
        });
      } else {
        notifySuccess("Article réactivé", {
          description: `"${designation}" est de nouveau disponible.`,
          next: "Vous pouvez l'utiliser en entrée, sortie ou transfert.",
        });
      }
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Impossible de modifier l'article",
        "Vérifiez vos droits (Admin / Gestionnaire).",
      );
    } finally {
      setLoading(false);
    }
  }

  async function onDelete() {
    setLoading(true);
    try {
      await deleteEntity("articles", id);
      notifySuccess("Article supprimé", {
        description: `"${designation}" a été retiré.`,
        next: "S'il était lié au stock, la suppression a été refusée — désactivez-le.",
      });
      setConfirmDelete(false);
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Suppression impossible",
        "Désactivez l'article s'il a déjà du stock ou des équipements.",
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
            aria-label="Actions article"
            disabled={loading}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem asChild>
            <Link href={`/articles/${id}`}>
              <Pencil className="size-4" />
              Modifier
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={(e) => {
              e.preventDefault();
              void toggleActive();
            }}
          >
            <Power className="size-4" />
            {isActive ? "Désactiver" : "Réactiver"}
          </DropdownMenuItem>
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
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l&apos;article ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {designation} » sera définitivement supprimé. Impossible s&apos;il
              a déjà du stock ou des équipements — désactivez-le alors.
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
