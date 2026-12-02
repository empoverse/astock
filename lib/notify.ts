import { toast } from "sonner";

type NotifyOptions = {
  description?: string;
  next?: string;
  duration?: number;
};

function withGuide(description?: string, next?: string) {
  if (description && next) return `${description}\n→ ${next}`;
  return next ? `→ ${next}` : description;
}

/** Success toast that tells the user what happened and what to do next. */
export function notifySuccess(title: string, options: NotifyOptions = {}) {
  toast.success(title, {
    description: withGuide(options.description, options.next),
    duration: options.duration ?? 4500,
  });
}

/** Error toast with recovery guidance. */
export function notifyError(
  error: unknown,
  fallback = "Une erreur est survenue",
  next = "Vérifiez les champs et réessayez",
) {
  const message = error instanceof Error ? error.message : fallback;
  toast.error(message, {
    description: `→ ${next}`,
    duration: 6000,
  });
}

/** Informational guidance (e.g. empty state tip). */
export function notifyInfo(title: string, options: NotifyOptions = {}) {
  toast.message(title, {
    description: withGuide(options.description, options.next),
    duration: options.duration ?? 4000,
  });
}
