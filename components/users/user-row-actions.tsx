"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Power } from "lucide-react";
import { toggleUserActiveAction } from "@/lib/actions/users";
import { notifyError, notifySuccess } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function UserRowActions({
  userId,
  name,
  isActive,
  disabled,
}: {
  userId: string;
  name: string;
  isActive: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggleActive() {
    setLoading(true);
    try {
      await toggleUserActiveAction(userId, !isActive);
      if (isActive) {
        notifySuccess("Compte désactivé", {
          description: `"${name}" ne peut plus se connecter.`,
          next: "Réactivez le compte pour rétablir l'accès.",
        });
      } else {
        notifySuccess("Compte réactivé", {
          description: `"${name}" peut à nouveau se connecter.`,
          next: "Informez l'utilisateur de ses identifiants si besoin.",
        });
      }
      router.refresh();
    } catch (error) {
      notifyError(
        error,
        "Impossible de modifier le compte",
        "Seuls les administrateurs peuvent activer/désactiver un utilisateur.",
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
          aria-label="Actions utilisateur"
          disabled={loading || disabled}
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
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
