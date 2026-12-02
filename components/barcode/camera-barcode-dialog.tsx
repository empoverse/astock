"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";
import { Camera, Flashlight, FlashlightOff } from "lucide-react";
import { notifyError } from "@/lib/notify";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CameraBarcodeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  onDetected: (code: string) => void | boolean | Promise<void | boolean>;
};

export function CameraBarcodeDialog({
  open,
  onOpenChange,
  title = "Scanner un code-barres",
  description = "Cadrez le code dans la zone. Vous pouvez aussi saisir le code manuellement.",
  onDetected,
}: CameraBarcodeDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const handlingRef = useRef(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [manual, setManual] = useState("");
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setManual("");
      setTorchOn(false);
      setTorchSupported(false);
      handlingRef.current = false;
      return;
    }

    void startCamera();
    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- start/stop only when open flips
  }, [open]);

  function getVideoTrack() {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    return stream?.getVideoTracks()[0] ?? null;
  }

  async function startCamera() {
    if (!videoRef.current) return;
    setStarting(true);
    try {
      stopCamera();
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromConstraints(
        {
          audio: false,
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        },
        videoRef.current,
        (result, error) => {
          if (result) {
            void handleCode(result.getText());
          }
          if (error && error.name !== "NotFoundException") {
            // Continuous decode emits NotFoundException — ignore.
          }
        },
      );
      controlsRef.current = controls;

      const track = getVideoTrack();
      const caps = track?.getCapabilities?.() as
        | (MediaTrackCapabilities & { torch?: boolean })
        | undefined;
      setTorchSupported(Boolean(caps?.torch));
    } catch {
      notifyError(
        new Error("Impossible d'accéder à la caméra."),
        "Caméra indisponible",
        "Autorisez la caméra dans le navigateur, ou saisissez le code manuellement.",
      );
    } finally {
      setStarting(false);
    }
  }

  function stopCamera() {
    try {
      controlsRef.current?.stop();
    } catch {
      // ignore
    }
    controlsRef.current = null;
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  async function toggleTorch() {
    const next = !torchOn;
    try {
      if (controlsRef.current?.switchTorch) {
        await controlsRef.current.switchTorch(next);
        setTorchOn(next);
        return;
      }
      const track = getVideoTrack();
      if (!track) return;
      await track.applyConstraints({
        // @ts-expect-error torch is supported on Chromium mobile
        advanced: [{ torch: next }],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  }

  async function handleCode(raw: string) {
    const code = raw.trim();
    if (!code || handlingRef.current) return;
    handlingRef.current = true;
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(40);
      }
      const keepOpen = await onDetected(code);
      if (keepOpen === true) {
        window.setTimeout(() => {
          handlingRef.current = false;
        }, 900);
        return;
      }
      onOpenChange(false);
    } catch {
      handlingRef.current = false;
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Camera className="size-4" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-black">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            muted
            playsInline
            autoPlay
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-28 w-[78%] rounded-lg border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
          </div>
          {starting ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm text-white">
              Ouverture de la caméra…
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {torchSupported ? (
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => void toggleTorch()}
            >
              {torchOn ? <FlashlightOff /> : <Flashlight />}
              {torchOn ? "Éteindre" : "Lampe"}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => void startCamera()}
          >
            Relancer la caméra
          </Button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="manual-barcode">Saisie manuelle</Label>
          <div className="flex gap-2">
            <Input
              id="manual-barcode"
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              placeholder="Coller ou taper le code…"
              autoComplete="off"
              enterKeyHint="done"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleCode(manual);
                }
              }}
            />
            <Button
              type="button"
              onClick={() => void handleCode(manual)}
              disabled={!manual.trim()}
            >
              OK
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
