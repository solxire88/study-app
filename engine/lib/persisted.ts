"use client";
// LOCKED (engine zone). Tiny localStorage-backed state: layout choice, exercise marks, scratch answers.
// Values are plain strings so useSyncExternalStore snapshots stay referentially stable. No backend.
import { useCallback, useSyncExternalStore } from "react";
import { toast } from "@/engine/lib/toast";

const listeners = new Set<() => void>();
/** Values the browser refused to store (storage full or disabled): kept until the page is closed. */
const unsaved = new Map<string, string>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read(key: string): string {
  const pending = unsaved.get(key);
  if (pending !== undefined) return pending;
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string, quiet = false) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, value);
    if (!quiet) toast("Could not save on this device. This change is lost when you close the page.");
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

/** Non-hook access for event handlers that need read-modify-write. `quiet` skips the "could not save" message. */
export const readKey = read;
export const writeKey = write;
