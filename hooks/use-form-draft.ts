"use client";

import { useEffect, useRef } from "react";

/** Persist unfinished form state in sessionStorage (no offline sync). */
export function useFormDraft<T>(key: string, value: T, setValue: (v: T) => void) {
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(key);
      if (raw) {
        setValue(JSON.parse(raw) as T);
      }
    } catch {
      // ignore corrupt drafts
    }
    hydrated.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- hydrate once
  }, [key]);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // quota / private mode
    }
  }, [key, value]);
}

export function clearFormDraft(key: string) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore
  }
}
