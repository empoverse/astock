"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Power } from "lucide-react";
import { setEntityActive } from "@/lib/actions/catalog";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Button } from "@/components/ui/button";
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
}: {
  table: EntityTable;
  id: string;
  isActive: boolean;
  name?: string;
  onEdit?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const label = LABELS[table];

  async function toggleActive() {
    setLoading(true);
    try {
      await setEntityActive(table, id, !isActive);
      if (isActive) {
        notifySuccess(`${label} désactivé`, {
          description: name ? `"${name}" n'apparaîtra plus dans les listes actives.` : undefined,
          next: "Vous pourrez le réactiver à tout moment depuis ce menu.",
        });
      } else {
        notifySuccess(`${label} réactivé`, {
          description: name ? `"${name}" est de nouveau disponible.` : undefined,
          next: "Il est à nouveau sélectionnable dans les formulaires.",
        });
      }
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        `Impossible de modifier le statut`,
        "Vérifiez vos droits (Admin / Gestionnaire) puis réessayez.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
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
        {onEdit ? <DropdownMenuSeparator /> : null}
        <DropdownMenuItem
          onSelect={(e) => {
            e.preventDefault();
            void toggleActive();
          }}
          variant={isActive ? "destructive" : "default"}
        >
          <Power className="size-4" />
          {isActive ? "Désactiver" : "Réactiver"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
