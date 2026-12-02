"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  ScanBarcode,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { normalizeBarcode } from "@/lib/barcode/normalize";
import { notifySuccess } from "@/lib/notify";
import { CameraBarcodeDialog } from "@/components/barcode/camera-barcode-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type Mode = "article" | "movement";

type FoundArticle = {
  id: string;
  ref: string;
  designation: string;
};

/**
 * Camera barcode button for list pages.
 * - article: opens the matching article fiche
 * - movement: asks Entrée / Sortie with article prefilled
 */
export function BarcodeNavScan({
  mode,
  label = "Scanner",
  className,
  variant = "outline",
  size = "default",
}: {
  mode: Mode;
  label?: string;
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "icon";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<FoundArticle | null>(null);
  const [unknownCode, setUnknownCode] = useState<string | null>(null);

  async function lookup(code: string) {
    const value = normalizeBarcode(code);
    if (!value) return true;

    const supabase = createClient();
    const [{ data: byBarcode }, { data: byRef }, { data: equipment }] =
      await Promise.all([
        supabase
          .from("articles")
          .select("id, ref, designation, barcode")
          .eq("barcode", value)
          .maybeSingle(),
        supabase
          .from("articles")
          .select("id, ref, designation, barcode")
          .ilike("ref", value)
          .maybeSingle(),
        supabase
          .from("equipment_units")
          .select("id, article_id, serial_number, barcode")
          .or(`barcode.eq.${value},serial_number.eq.${value}`)
          .maybeSingle(),
      ]);

    let article = byBarcode ?? byRef;
    if (!article && equipment?.article_id) {
      const { data } = await supabase
        .from("articles")
        .select("id, ref, designation, barcode")
        .eq("id", equipment.article_id)
        .maybeSingle();
      article = data;
    }

    if (!article) {
      setUnknownCode(value);
      return false;
    }

    notifySuccess("Code reconnu", {
      description: `${article.ref} — ${article.designation}`,
    });

    if (mode === "article") {
      router.push(`/articles/${article.id}`);
      return false;
    }

    setFound({
      id: article.id,
      ref: article.ref,
      designation: article.designation,
    });
    return false;
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={cn("touch-manipulation", className)}
        onClick={() => setOpen(true)}
      >
        <ScanBarcode className="size-4" />
        {size === "icon" ? <span className="sr-only">{label}</span> : label}
      </Button>
      <CameraBarcodeDialog
        open={open}
        onOpenChange={setOpen}
        title={
          mode === "article"
            ? "Scanner un article"
            : "Scanner pour un mouvement"
        }
        description={
          mode === "article"
            ? "Ouvre la fiche article correspondante."
            : "Après le scan, choisissez Entrée ou Sortie."
        }
        onDetected={lookup}
      />

      <Dialog
        open={!!found}
        onOpenChange={(next) => {
          if (!next) setFound(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Article scanné</DialogTitle>
            <DialogDescription>
              {found ? `${found.ref} — ${found.designation}` : null}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button asChild>
              <Link href={`/stock/reception?article_id=${found?.id ?? ""}`}>
                <ArrowDownToLine />
                Entrée stock
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/stock/sortie?article_id=${found?.id ?? ""}`}>
                <ArrowUpFromLine />
                Sortie stock
              </Link>
            </Button>
            <Button variant="ghost" asChild>
              <Link href={`/articles/${found?.id ?? ""}`}>Voir l&apos;article</Link>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!unknownCode}
        onOpenChange={(next) => {
          if (!next) setUnknownCode(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Code inconnu</DialogTitle>
            <DialogDescription>
              Aucun article ne correspond à{" "}
              <span className="font-mono text-foreground">{unknownCode}</span>.
              Le catalogue est peut‑être vide, ou ce code n&apos;est pas encore
              enregistré.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button asChild>
              <Link
                href={`/articles/nouveau?barcode=${encodeURIComponent(unknownCode ?? "")}`}
              >
                <Plus />
                Créer l&apos;article avec ce code
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setUnknownCode(null)}>
              Rescanner
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
