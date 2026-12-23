"use client";
// LOCKED (engine zone). Per-chapter "done" markers in localStorage. No backend.
import { useCallback, useMemo } from "react";
import { useNav } from "@/engine/components/nav-context";
import { readKey, usePersisted } from "@/engine/lib/persisted";

function parse(raw: string): string[] {
  try {
    const value = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function useProgress() {
  const { storageKey, chapters } = useNav();
  const key = `${storageKey}:done`;
  const [raw, setRaw] = usePersisted(key);
  const done = useMemo(() => parse(raw), [raw]);

  const setDone = useCallback(
    (slug: string, value: boolean) => {
      const next = new Set(parse(readKey(key)));
      if (value) next.add(slug);
      else next.delete(slug);
      setRaw(JSON.stringify([...next]));
    },
    [key, setRaw],
  );

  const doneSet = new Set(done.filter((s) => chapters.some((c) => c.slug === s)));
  return { done: doneSet, doneCount: doneSet.size, total: chapters.length, isDone: (slug: string) => doneSet.has(slug), setDone };
}
