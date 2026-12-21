"use client";
// LOCKED (engine zone). Tiny localStorage-backed state: layout choice, exercise marks, scratch answers.
// Values are plain strings so useSyncExternalStore snapshots stay referentially stable. No backend.
import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    /* storage full or disabled: best effort */
  }
  listeners.forEach((l) => l());
}

/** One string value under `key`. Empty string means "unset". */
export function usePersisted(key: string): [string, (value: string) => void] {
  const value = useSyncExternalStore(subscribe, () => read(key), () => "");
  const set = useCallback((v: string) => write(key, v), [key]);
  return [value, set];
}

/** Reads `${prefix}${id}` for every id at once. Returns a map id -> stored string. */
export function usePersistedMap(prefix: string, ids: string[]): Record<string, string> {
  const raw = useSyncExternalStore(
    subscribe,
    () => ids.map((id) => read(`${prefix}${id}`)).join("\n"),
    () => "",
  );
  const parts = raw.split("\n");
  const out: Record<string, string> = {};
  ids.forEach((id, i) => {
    out[id] = parts[i] ?? "";
  });
  return out;
}

/** Non-hook access for event handlers that need read-modify-write. */
export const readKey = read;
export const writeKey = write;
