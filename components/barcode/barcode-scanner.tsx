"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, Search } from "lucide-react";
import { notifyError } from "@/lib/notify";
import { normalizeBarcode } from "@/lib/barcode/normalize";
import { createClient } from "@/lib/supabase/client";
import { CameraBarcodeDialog } from "@/components/barcode/camera-barcode-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

type ScanResult =
  | {
      kind: "article";
      id: string;
      ref: string;
      designation: string;
      barcode: string | null;
    }
  | {
      kind: "equipment";
      id: string;
      serial_number: string;
      barcode: string | null;
      articleId?: string;
      article?: string;
    }
  | {
      kind: "unknown";
      code: string;
    };

export function BarcodeScanner() {
  const [manual, setManual] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup(code: string) {
    const value = normalizeBarcode(code);
    if (!value) return;
    setBusy(true);
    setResult(null);
    try {
      const supabase = createClient();
      const [{ data: article }, { data: equipment }] = await Promise.all([
        supabase
          .from("articles")
          .select("id, ref, designation, barcode")
          .eq("barcode", value)
          .maybeSingle(),
        supabase
          .from("equipment_units")
          .select("id, serial_number, barcode, article_id, articles(designation)")
          .or(`barcode.eq.${value},serial_number.eq.${value}`)
          .maybeSingle(),
      ]);

      if (equipment) {
        const articleRel = Array.isArray(equipment.articles)
          ? equipment.articles[0]
          : equipment.articles;
        setResult({
          kind: "equipment",
          id: equipment.id,
          serial_number: equipment.serial_number,
          barcode: equipment.barcode,
          articleId: equipment.article_id ?? undefined,
          article: articleRel?.designation,
        });
      } else if (article) {
        setResult({
          kind: "article",
          id: article.id,
          ref: article.ref,
          designation: article.designation,
          barcode: article.barcode,
        });
      } else {
        // Fallback: match by article ref
        const { data: byRef } = await supabase
          .from("articles")
          .select("id, ref, designation, barcode")
          .ilike("ref", value)
          .maybeSingle();
        if (byRef) {
          setResult({
            kind: "article",
            id: byRef.id,
            ref: byRef.ref,
            designation: byRef.designation,
            barcode: byRef.barcode,
          });
        } else {
          setResult({ kind: "unknown", code: value });
        }
      }
    } catch (err) {
      notifyError(
        err,
        "Erreur de recherche",
        "Réessayez ou saisissez le code manuellement.",
      );
    } finally {
      setBusy(false);
    }
  }

  const articleIdForMovement =
    result?.kind === "article"
      ? result.id
      : result?.kind === "equipment"
        ? result.articleId
        : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="order-1 lg:order-2">
        <CardHeader>
          <CardTitle className="text-base">Saisie / résultat</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="barcode">Code-barres / n° de série</Label>
            <Input
              id="barcode"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void lookup(manual);
              }}
              placeholder="Scanner ou coller un code…"
              autoComplete="off"
              inputMode="text"
              enterKeyHint="search"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              className="w-full sm:w-auto"
              disabled={busy}
              onClick={() => void lookup(manual)}
            >
              <Search className="size-4" />
              {busy ? "Recherche…" : "Rechercher"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full sm:w-auto"
              onClick={() => setCameraOpen(true)}
            >
              <Camera className="size-4" />
              Caméra
            </Button>
          </div>

          {result ? (
            <div className="space-y-3 rounded-xl border p-4 text-sm">
              {result.kind === "article" ? (
                <>
                  <div>
                    <p className="font-medium">Article trouvé</p>
                    <p className="text-muted-foreground">
                      {result.ref} — {result.designation}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button asChild size="sm">
                      <Link href={`/articles/${result.id}`}>
                        Ouvrir l&apos;article
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link
                        href={`/stock/reception?article_id=${result.id}`}
                      >
                        Entrée stock
                      </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/stock/sortie?article_id=${result.id}`}>
                        Sortie stock
                      </Link>
                    </Button>
                  </div>
                </>
              ) : result.kind === "equipment" ? (
                <>
                  <div>
                    <p className="font-medium">Équipement trouvé</p>
                    <p className="text-muted-foreground">
                      {result.serial_number}
                      {result.article ? ` · ${result.article}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                    <Button asChild size="sm">
                      <Link href={`/equipements/${result.id}`}>
                        Ouvrir l&apos;équipement
                      </Link>
                    </Button>
                    {articleIdForMovement ? (
                      <>
                        <Button asChild size="sm" variant="outline">
                          <Link
                            href={`/stock/reception?article_id=${articleIdForMovement}`}
                          >
                            Entrée stock
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <Link
                            href={`/stock/sortie?article_id=${articleIdForMovement}`}
                          >
                            Sortie stock
                          </Link>
                        </Button>
                      </>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <p className="font-medium">Code inconnu</p>
                    <p className="font-mono text-muted-foreground">
                      {result.code}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      Aucun article dans le catalogue. Créez-le pour pouvoir
                      scanner ce code ensuite.
                    </p>
                  </div>
                  <Button asChild size="sm">
                    <Link
                      href={`/articles/nouveau?barcode=${encodeURIComponent(result.code)}`}
                    >
                      Créer l&apos;article
                    </Link>
                  </Button>
                </>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="order-2 lg:order-1">
        <CardHeader>
          <CardTitle className="text-base">Scan caméra</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Utilisez la caméra du téléphone pour lire un code-barres article ou
            un n° de série équipement, puis lancez une entrée / sortie.
          </p>
          <Button className="w-full" onClick={() => setCameraOpen(true)}>
            <Camera className="size-4" />
            Ouvrir le scanner
          </Button>
        </CardContent>
      </Card>

      <CameraBarcodeDialog
        open={cameraOpen}
        onOpenChange={setCameraOpen}
        onDetected={async (code) => {
          setManual(code);
          await lookup(code);
        }}
      />
    </div>
  );
}
