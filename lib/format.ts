import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  return format(date, "dd/MM/yyyy", { locale: fr });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? parseISO(value) : value;
  return format(date, "dd/MM/yyyy HH:mm", { locale: fr });
}

export function formatRelative(value: string | Date | null | undefined): string {
  if (!value) return "—";
  // Absolute datetime avoids Date.now() during Cache Components prerender.
  // Use formatDateTime for SSR-safe display; relative time belongs on the client.
  return formatDateTime(value);
}

export function formatQuantity(value: number | null | undefined, unit?: string): string {
  if (value === null || value === undefined) return "—";
  const formatted = new Intl.NumberFormat("fr-MA", {
    maximumFractionDigits: 3,
  }).format(value);
  return unit ? `${formatted} ${unit}` : formatted;
}
