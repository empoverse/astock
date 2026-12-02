"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  ChevronRight,
  FileBarChart,
  LogOut,
  Moon,
  Package,
  ScanLine,
  Settings,
  Sun,
  Users,
} from "lucide-react";
import { useTheme } from "next-themes";
import { createClient } from "@/lib/supabase/client";
import { notifySuccess } from "@/lib/notify";
import { ROLE_LABELS } from "@/lib/constants";
import type { AppRole, CurrentUser } from "@/types/database";
import { PageHeader } from "@/components/layout/page-header";
import { AppLogoMark } from "@/components/layout/app-logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function initials(user: CurrentUser) {
  const name = user.profile?.full_name?.trim();
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
  }
  return (user.email?.[0] ?? "U").toUpperCase();
}

const LINKS: {
  href: string;
  label: string;
  icon: typeof Package;
  roles?: AppRole[];
}[] = [
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/scan", label: "Scanner", icon: ScanLine },
  { href: "/stock", label: "Stock", icon: Package },
  { href: "/rapports", label: "Rapports", icon: FileBarChart, roles: ["ADMIN", "STOCK_MANAGER", "AGENCY_MANAGER"] },
  { href: "/utilisateurs", label: "Utilisateurs", icon: Users, roles: ["ADMIN"] },
  { href: "/parametres", label: "Paramètres", icon: Settings, roles: ["ADMIN"] },
];

export default function ProfilPage() {
  const router = useRouter();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const supabase = createClient();
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();
      if (!authUser) {
        router.replace("/connexion");
        return;
      }
      const [{ data: profile }, { data: roles }] = await Promise.all([
        supabase
          .from("profiles")
          .select("*")
          .eq("id", authUser.id)
          .maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", authUser.id),
      ]);
      if (cancelled) return;
      setUser({
        id: authUser.id,
        email: authUser.email ?? "",
        profile: profile ?? null,
        roles: (roles ?? []).map((r) => r.role as AppRole),
        warehouseAccess: [],
      });
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    notifySuccess("Déconnexion réussie");
    router.push("/connexion");
    router.refresh();
  }

  if (loading || !user) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  const isAdmin = user.roles.includes("ADMIN");
  const visibleLinks = LINKS.filter(
    (l) =>
      !l.roles ||
      isAdmin ||
      l.roles.some((r) => user.roles.includes(r)),
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Profil" description="Compte et accès rapides." />

      <section className="flex items-center gap-3 rounded-2xl border bg-card p-4">
        <Avatar className="size-14">
          <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground">
            {initials(user)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate font-semibold">
            {user.profile?.full_name ?? "Utilisateur"}
          </p>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <div className="flex flex-wrap gap-1 pt-0.5">
            {user.roles.map((role) => (
              <Badge key={role} variant="secondary" className="text-[10px]">
                {ROLE_LABELS[role]}
              </Badge>
            ))}
          </div>
        </div>
        <AppLogoMark size={36} className="size-9 opacity-90" />
      </section>

      <section className="overflow-hidden rounded-2xl border">
        <button
          type="button"
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left touch-manipulation hover:bg-muted/50"
          onClick={() =>
            setTheme(resolvedTheme === "dark" ? "light" : "dark")
          }
        >
          {resolvedTheme === "dark" ? (
            <Sun className="size-5 text-muted-foreground" />
          ) : (
            <Moon className="size-5 text-muted-foreground" />
          )}
          <span className="flex-1 text-sm font-medium">
            Thème {resolvedTheme === "dark" ? "clair" : "sombre"}
          </span>
          <span className="text-xs text-muted-foreground capitalize">
            {theme === "system" ? "système" : theme}
          </span>
        </button>
        {visibleLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 border-t px-4 py-3.5 touch-manipulation hover:bg-muted/50"
            >
              <Icon className="size-5 text-muted-foreground" />
              <span className="flex-1 text-sm font-medium">{item.label}</span>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          );
        })}
      </section>

      <Button
        variant="destructive"
        className="w-full"
        onClick={() => void handleSignOut()}
      >
        <LogOut />
        Se déconnecter
      </Button>
    </div>
  );
}
