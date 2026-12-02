"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { notifyError } from "@/lib/notify";
import { createClient } from "@/lib/supabase/client";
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
      article?: string;
    };

export function BarcodeScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [manual, setManual] = useState("");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [busy, setBusy] = useState(false);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  async function lookup(code: string) {
    const value = code.trim();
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
          .select("id, serial_number, barcode, articles(designation)")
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
        notifyError(new Error("Aucun article ou équipement trouvé."), "Introuvable", "Vérifiez le code ou créez l'article dans le catalogue.");
      }
    } catch (err) {
      notifyError(err, "Erreur de recherche", "Réessayez ou saisissez le code manuellement.");
    } finally {
      setBusy(false);
    }
  }

  async function startCamera() {
    try {
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;
      setScanning(true);
      await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current!,
        (res, err) => {
          if (res) {
            const text = res.getText();
            stopCamera();
            void lookup(text);
          }
          if (err && !(err.name === "NotFoundException")) {
            // ignore continuous not-found while scanning
          }
        },
      );
    } catch {
      notifyError(new Error("Impossible d'accéder à la caméra."), "Caméra indisponible", "Autorisez la caméra ou utilisez la saisie manuelle.");
      setScanning(false);
    }
  }

  function stopCamera() {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    readerRef.current = null;
    setScanning(false);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="order-1 lg:order-2">
        <CardHeader>
          <CardTitle className="text-base">Saisie manuelle</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="barcode">Code-barres / n° de série</Label>
            <Input
              id="barcode"
              className="h-11 md:h-9"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void lookup(manual);
              }}
              placeholder="Scanner ou coller un code…"
              autoComplete="off"
              inputMode="text"
            />
          </div>
          <Button
            className="h-11 w-full md:h-9 md:w-auto"
            disabled={busy}
            onClick={() => void lookup(manual)}
          >
            {busy ? "Recherche…" : "Rechercher"}
          </Button>

          {result ? (
            <div className="rounded-xl border p-4 text-sm">
              {result.kind === "article" ? (
                <>
                  <p className="font-medium">Article trouvé</p>
                  <p className="text-muted-foreground">
                    {result.ref} — {result.designation}
                  </p>
                  <Button asChild className="mt-3" size="sm">
                    <Link href={`/articles/${result.id}`}>Ouvrir l&apos;article</Link>
                  </Button>
                </>
              ) : (
                <>
                  <p className="font-medium">Équipement trouvé</p>
                  <p className="text-muted-foreground">
                    {result.serial_number}
                    {result.article ? ` · ${result.article}` : ""}
                  </p>
                  <Button asChild className="mt-3" size="sm">
                    <Link href={`/equipements/${result.id}`}>
                      Ouvrir l&apos;équipement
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
          <CardTitle className="text-base">Caméra</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="aspect-video overflow-hidden rounded-xl border bg-black/90">
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          </div>
          <div className="flex gap-2">
            {!scanning ? (
              <Button className="h-11 w-full md:h-9 md:w-auto" onClick={startCamera}>
                Démarrer le scan
              </Button>
            ) : (
              <Button
                variant="outline"
                className="h-11 w-full md:h-9 md:w-auto"
                onClick={stopCamera}
              >
                Arrêter
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
