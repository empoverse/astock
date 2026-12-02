"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Boxes,
  FileText,
  LayoutDashboard,
  Package,
  Search,
  UsersRound,
  Wrench,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getStaticSearchEntries } from "@/lib/search/static-entries";
import type { AppRole } from "@/types/database";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

type LiveHit = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  kind: "article" | "intervention" | "employee" | "supplier";
};

function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matchesQuery(haystack: string[], query: string) {
  const q = normalize(query);
  if (!q) return true;
  return haystack.some((h) => normalize(h).includes(q));
}

function kindIcon(kind: LiveHit["kind"]) {
  switch (kind) {
    case "article":
      return Boxes;
    case "intervention":
      return Wrench;
    case "employee":
      return UsersRound;
    case "supplier":
      return Package;
  }
}

export function GlobalSearch({
  roles,
  className,
  triggerClassName,
  compact,
}: {
  roles: AppRole[];
  className?: string;
  triggerClassName?: string;
  /** Icon-only trigger (mobile). */
  compact?: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [liveHits, setLiveHits] = useState<LiveHit[]>([]);
  const [loadingLive, setLoadingLive] = useState(false);

  const staticEntries = useMemo(() => getStaticSearchEntries(roles), [roles]);

  const filteredStatic = useMemo(() => {
    if (!query.trim()) return staticEntries.slice(0, 12);
    return staticEntries
      .filter((e) =>
        matchesQuery([e.title, e.group, ...e.keywords], query),
      )
      .slice(0, 20);
  }, [staticEntries, query]);

  const groupedStatic = useMemo(() => {
    const map = new Map<string, typeof filteredStatic>();
    for (const entry of filteredStatic) {
      const list = map.get(entry.group) ?? [];
      list.push(entry);
      map.set(entry.group, list);
    }
    return [...map.entries()];
  }, [filteredStatic]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setLiveHits([]);
      return;
    }
  }, [open]);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      setLiveHits([]);
      setLoadingLive(false);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingLive(true);
      try {
        const supabase = createClient();
        const safe = q.replace(/[%_,.()]/g, " ").trim();
        if (!safe) {
          setLiveHits([]);
          setLoadingLive(false);
          return;
        }
        const pattern = `%${safe}%`;
        const [articles, interventions, employees, suppliers] =
          await Promise.all([
            supabase
              .from("articles")
              .select("id, ref, designation, barcode")
              .or(
                `ref.ilike.${pattern},designation.ilike.${pattern},barcode.ilike.${pattern}`,
              )
              .limit(6),
            supabase
              .from("interventions")
              .select("id, reference, title")
              .or(`reference.ilike.${pattern},title.ilike.${pattern}`)
              .limit(5),
            supabase
              .from("employees")
              .select("id, matricule, full_name")
              .or(`matricule.ilike.${pattern},full_name.ilike.${pattern}`)
              .limit(5),
            supabase
              .from("suppliers")
              .select("id, code, name")
              .or(`code.ilike.${pattern},name.ilike.${pattern}`)
              .limit(4),
          ]);

        if (cancelled) return;

        const hits: LiveHit[] = [
          ...(articles.data ?? []).map((a) => ({
            id: `article-${a.id}`,
            title: a.designation,
            subtitle: `${a.ref}${a.barcode ? ` · ${a.barcode}` : ""}`,
            href: `/articles/${a.id}`,
            kind: "article" as const,
          })),
          ...(interventions.data ?? []).map((i) => ({
            id: `int-${i.id}`,
            title: i.title,
            subtitle: i.reference,
            href: `/interventions/${i.id}`,
            kind: "intervention" as const,
          })),
          ...(employees.data ?? []).map((e) => ({
            id: `emp-${e.id}`,
            title: e.full_name,
            subtitle: e.matricule,
            href: `/personnel`,
            kind: "employee" as const,
          })),
          ...(suppliers.data ?? []).map((s) => ({
            id: `sup-${s.id}`,
            title: s.name,
            subtitle: s.code,
            href: `/fournisseurs`,
            kind: "supplier" as const,
          })),
        ];
        setLiveHits(hits);
      } catch {
        if (!cancelled) setLiveHits([]);
      } finally {
        if (!cancelled) setLoadingLive(false);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  return (
    <>
      <Button
        type="button"
        variant={compact ? "ghost" : "outline"}
        size={compact ? "icon" : "default"}
        className={cn(
          compact
            ? "touch-target"
            : "h-9 w-full justify-start gap-2 px-3 font-normal text-muted-foreground",
          triggerClassName,
        )}
        onClick={() => setOpen(true)}
        aria-label="Rechercher"
      >
        <Search className="size-4 shrink-0" />
        {!compact ? (
          <>
            <span className="truncate">Pages, articles, options…</span>
            <kbd className="pointer-events-none ml-auto hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
              ⌘K
            </kbd>
          </>
        ) : null}
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Recherche SRM Pilot"
        description="Pages, actions et données"
        className={cn("sm:max-w-xl", className)}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Rechercher une page, une action, un article…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            <CommandEmpty>
              {loadingLive
                ? "Recherche…"
                : query.trim().length < 2
                  ? "Tapez pour filtrer pages et options."
                  : "Aucun résultat."}
            </CommandEmpty>

            {groupedStatic.map(([group, items]) => (
              <CommandGroup key={group} heading={group}>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={`${item.title} ${item.group}`}
                    onSelect={() => go(item.href)}
                  >
                    <LayoutDashboard className="size-4 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{item.title}</p>
                    </div>
                    <FileText className="size-3.5 opacity-0" aria-hidden />
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}

            {liveHits.length > 0 ? (
              <>
                <CommandSeparator />
                <CommandGroup heading="Données">
                  {liveHits.map((hit) => {
                    const Icon = kindIcon(hit.kind);
                    return (
                      <CommandItem
                        key={hit.id}
                        value={`${hit.title} ${hit.subtitle}`}
                        onSelect={() => go(hit.href)}
                      >
                        <Icon className="size-4 text-muted-foreground" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate">{hit.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {hit.subtitle}
                          </p>
                        </div>
                      </CommandItem>
                    );
                  })}
                </CommandGroup>
              </>
            ) : null}

            {query.trim().length >= 2 ? (
              <>
                <CommandSeparator />
                <CommandGroup heading="Voir tout">
                  <CommandItem
                    value={`articles ${query}`}
                    onSelect={() =>
                      go(`/articles?q=${encodeURIComponent(query.trim())}`)
                    }
                  >
                    <Boxes className="size-4 text-muted-foreground" />
                    <span>Rechercher « {query.trim()} » dans les articles</span>
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
