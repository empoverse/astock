"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  LogOut,
  Search,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { AppLogoMark } from "@/components/layout/app-logo";
import { createClient } from "@/lib/supabase/client";
import type { CurrentUser } from "@/types/database";
import { notifySuccess } from "@/lib/notify";

const TITLE_MAP: { match: (path: string) => boolean; title: string }[] = [
  { match: (p) => p.startsWith("/tableau-de-bord"), title: "Accueil" },
  { match: (p) => p.startsWith("/stock/reception"), title: "Entrée stock" },
  { match: (p) => p.startsWith("/stock/sortie"), title: "Sortie stock" },
  { match: (p) => p.startsWith("/stock/ajustement"), title: "Ajustement" },
  { match: (p) => p === "/stock" || p.startsWith("/stock/"), title: "Stock" },
  { match: (p) => p.startsWith("/articles"), title: "Articles" },
  { match: (p) => p.startsWith("/categories"), title: "Catégories" },
  { match: (p) => p.startsWith("/equipements"), title: "Équipements" },
  { match: (p) => p.startsWith("/mouvements"), title: "Mouvements" },
  { match: (p) => p.startsWith("/transferts"), title: "Transferts" },
  { match: (p) => p.startsWith("/inventaires"), title: "Inventaires" },
  { match: (p) => p.startsWith("/scan"), title: "Scanner" },
  { match: (p) => p.startsWith("/interventions"), title: "Interventions" },
  { match: (p) => p.startsWith("/documents"), title: "Documents" },
  { match: (p) => p.startsWith("/profil"), title: "Profil" },
  { match: (p) => p.startsWith("/notifications"), title: "Notifications" },
  { match: (p) => p.startsWith("/agences"), title: "Agences" },
  { match: (p) => p.startsWith("/fournisseurs"), title: "Fournisseurs" },
  { match: (p) => p.startsWith("/rapports"), title: "Rapports" },
  { match: (p) => p.startsWith("/utilisateurs"), title: "Utilisateurs" },
  { match: (p) => p.startsWith("/parametres"), title: "Paramètres" },
];

function pageTitleFromPath(pathname: string, fallback?: string) {
  return TITLE_MAP.find((t) => t.match(pathname))?.title ?? fallback ?? "SRM Pilot";
}

function initials(user: CurrentUser) {
  const name = user.profile?.full_name?.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    return (parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "");
  }
  return (user.email?.[0] ?? "U").toUpperCase();
}

export function AppHeader({
  user,
  title,
}: {
  user: CurrentUser;
  title?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const pageTitle = title ?? pageTitleFromPath(pathname);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    notifySuccess("Déconnexion réussie", {
      next: "Reconnectez-vous pour accéder à l'application.",
    });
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
      <div className="flex h-12 items-center gap-2 px-3 pt-[env(safe-area-inset-top)] sm:h-14 sm:gap-3 sm:px-4">
        <SidebarTrigger className="touch-target shrink-0" />
        <Separator orientation="vertical" className="hidden h-6 sm:block" />

        <Link
          href="/tableau-de-bord"
          className="shrink-0 md:hidden"
          aria-label="Accueil SRM Pilot"
        >
          <AppLogoMark size={28} className="size-7" />
        </Link>

        <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <h1 className="min-w-0 truncate text-sm font-semibold tracking-tight md:text-base">
            {pageTitle}
          </h1>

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
              aria-label={
                mobileSearchOpen ? "Fermer la recherche" : "Rechercher"
              }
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

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="touch-target rounded-full"
                  aria-label="Menu profil"
                >
                  <Avatar className="size-8">
                    <AvatarFallback className="bg-primary text-[10px] font-semibold text-primary-foreground">
                      {initials(user).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="space-y-0.5 font-normal">
                  <p className="truncate text-sm font-medium">
                    {user.profile?.full_name ?? "Utilisateur"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/profil">
                    <UserRound />
                    Profil
                  </Link>
                </DropdownMenuItem>
                {user.roles.includes("ADMIN") ? (
                  <DropdownMenuItem asChild>
                    <Link href="/parametres">
                      <Settings />
                      Paramètres
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => void handleSignOut()}
                >
                  <LogOut />
                  Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
              className="h-11 pl-8"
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
