"use client";

import { useState } from "react";
import { ScanBarcode } from "lucide-react";
import { matchArticleByCode } from "@/lib/barcode/match-article";
import { notifyError, notifySuccess } from "@/lib/notify";
import type { ArticleOption } from "@/components/inventory/types";
import { CameraBarcodeDialog } from "@/components/barcode/camera-barcode-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ArticleBarcodeScanProps = {
  articles: ArticleOption[];
  onArticle: (article: ArticleOption, code: string) => void | boolean;
  label?: string;
  className?: string;
  size?: "default" | "sm" | "icon";
  variant?: "default" | "outline" | "secondary" | "ghost";
  /** Keep dialog open for continuous scanning (caller returns true from onArticle). */
  continuous?: boolean;
};

export function ArticleBarcodeScan({
  articles,
  onArticle,
  label = "Scanner",
  className,
  size = "sm",
  variant = "outline",
  continuous = false,
}: ArticleBarcodeScanProps) {
  const [open, setOpen] = useState(false);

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
        title="Scanner un article"
        description="Scannez le code-barres ou la référence de l'article pour le sélectionner."
        onDetected={(code) => {
          const article = matchArticleByCode(articles, code);
          if (!article) {
            notifyError(
              new Error("Article introuvable."),
              "Code inconnu",
              "Aucun article actif ne correspond à ce code. Vérifiez le code-barres dans le catalogue.",
            );
            return true; // keep open to retry
          }
          notifySuccess("Article scanné", {
            description: `${article.ref} — ${article.designation}`,
          });
          const keep = onArticle(article, code);
          return continuous || keep === true;
        }}
      />
    </>
  );
}
