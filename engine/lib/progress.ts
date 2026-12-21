"use client";
// LOCKED (engine zone). Per-chapter "done" markers in localStorage. No backend.
import { useCallback, useSyncExternalStore } from "react";
import { useNav } from "@/engine/components/nav-context";

const listeners = new Set<() => void>();
const EMPTY: string[] = [];
let cache: { key: string; raw: string | null; value: string[] } | null = null;

function read(key: string): string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return EMPTY;
  }
  if (cache && cache.key === key && cache.raw === raw) return cache.value;
  let value: string[] = EMPTY;
  try {
    const parsed = raw ? JSON.parse(raw) : [];
    value = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : EMPTY;
  } catch {
    value = EMPTY;
  }
  cache = { key, raw, value };
  return value;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useProgress() {
  const { storageKey, chapters } = useNav();
  const key = `${storageKey}:done`;
  const done = useSyncExternalStore(subscribe, () => read(key), () => EMPTY);

  const setDone = useCallback(
    (slug: string, value: boolean) => {
      const next = new Set(read(key));
      if (value) next.add(slug);
      else next.delete(slug);
      try {
        window.localStorage.setItem(key, JSON.stringify([...next]));
      } catch {
        /* storage full or disabled: progress is best-effort */
      }
      listeners.forEach((l) => l());
    },
    [key],
  );

  const doneSet = new Set(done.filter((s) => chapters.some((c) => c.slug === s)));
  return { done: doneSet, doneCount: doneSet.size, total: chapters.length, isDone: (slug: string) => doneSet.has(slug), setDone };
}
