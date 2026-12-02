"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import { createClient } from "@/lib/supabase/client";
import type { CurrentUser } from "@/types/database";
import { notifySuccess } from "@/lib/notify";

export function AppHeader({
  user,
  title,
}: {
  user: CurrentUser;
  title?: string;
}) {
  const router = useRouter();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    notifySuccess("Déconnexion réussie", { next: "Reconnectez-vous pour accéder à l'application." });
    router.push("/connexion");
    router.refresh();
  }

  function goSearch(raw: string) {
    const q = raw.trim();
    if (!q) return;
    setMobileSearchOpen(false);
    router.push(`/articles?q=${encodeURIComponent(q)}`);
  }

  return (
    <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/80">
      <div className="flex h-14 items-center gap-2 px-3 pt-[env(safe-area-inset-top)] sm:gap-3 sm:px-4">
        <SidebarTrigger className="touch-target shrink-0" />
        <Separator orientation="vertical" className="hidden h-6 sm:block" />
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <div className="min-w-0 truncate">
            {title ? (
              <h1 className="truncate text-sm font-semibold tracking-tight md:text-base">
                {title}
              </h1>
            ) : (
              <p className="truncate text-sm text-muted-foreground">
                Bienvenue, {user.profile?.full_name ?? user.email}
              </p>
            )}
          </div>

          <div className="hidden max-w-md flex-1 items-center gap-2 md:flex">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher article, code-barres, référence…"
                className="h-9 pl-8"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    goSearch((e.target as HTMLInputElement).value);
                  }
                }}
              />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="touch-target md:hidden"
              onClick={() => setMobileSearchOpen((open) => !open)}
              aria-label={mobileSearchOpen ? "Fermer la recherche" : "Rechercher"}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? (
                <X className="size-4" />
              ) : (
                <Search className="size-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="touch-target"
              onClick={() => router.push("/notifications")}
              aria-label="Notifications"
            >
              <Bell className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="touch-target"
              onClick={handleSignOut}
              aria-label="Déconnexion"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {mobileSearchOpen ? (
        <div className="border-t px-3 py-2 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="Rechercher article, code-barres…"
              className="h-10 pl-8"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  goSearch((e.target as HTMLInputElement).value);
                }
                if (e.key === "Escape") setMobileSearchOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}
    </header>
  );
}
