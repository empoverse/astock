"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ORDER = ["light", "dark", "system"] as const;

const LABELS = {
  light: "Clair",
  dark: "Sombre",
  system: "Système",
} as const;

export function ThemeToggle({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const current = mounted
    ? ((ORDER.includes(theme as (typeof ORDER)[number])
        ? theme
        : "light") as (typeof ORDER)[number])
    : "light";

  function cycle() {
    const index = ORDER.indexOf(current);
    const next = ORDER[(index + 1) % ORDER.length];
    setTheme(next);
  }

  const Icon =
    current === "dark" ? Moon : current === "system" ? Monitor : Sun;

  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "icon" : "default"}
      className={cn(
        "touch-manipulation",
        !compact && "w-full justify-start gap-2",
        className,
      )}
      aria-label={`Thème : ${LABELS[current]}. Appuyer pour changer.`}
      title="Clair → Sombre → Système"
      onClick={cycle}
    >
      <Icon className="size-4" />
      {!compact ? (
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span>Thème</span>
          <span className="text-xs font-normal text-muted-foreground">
            {LABELS[current]}
          </span>
        </span>
      ) : null}
    </Button>
  );
}
