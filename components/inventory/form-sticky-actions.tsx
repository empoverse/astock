"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export function FormStickyActions({
  loading,
  submitLabel,
  loadingLabel = "Enregistrement…",
  cancelHref = "/stock",
  onCancel,
}: {
  loading: boolean;
  submitLabel: string;
  loadingLabel?: string;
  cancelHref?: string;
  onCancel?: () => void;
}) {
  return (
    <div className="mobile-sticky-actions">
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:h-9 sm:w-auto"
            onClick={onCancel}
          >
            Annuler
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full sm:h-9 sm:w-auto"
            asChild
          >
            <Link href={cancelHref}>Annuler</Link>
          </Button>
        )}
        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full sm:h-9 sm:w-auto"
        >
          {loading ? loadingLabel : submitLabel}
        </Button>
      </div>
    </div>
  );
}
