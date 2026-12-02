"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
          next: "Vous pouvez l'utiliser en réception, sortie ou transfert.",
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

  return (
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
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant={isActive ? "destructive" : "default"}
          onSelect={(e) => {
            e.preventDefault();
            void toggleActive();
          }}
        >
          <Power className="size-4" />
          {isActive ? "Désactiver" : "Réactiver"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
