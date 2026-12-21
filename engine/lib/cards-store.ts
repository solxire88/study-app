"use client";
// LOCKED (engine zone). Deck state for the global Cards page, kept in localStorage (no backend):
//  - excluded: chapters left out of the deck       - removed: built-in cards hidden by the learner
//  - mine: cards the learner wrote                 - boxes: Leitner box per card (no clock, fully deterministic)
//  - seed: 0 = deck order, otherwise a seeded shuffle
import { useCallback, useMemo } from "react";
import { readKey, usePersisted, writeKey } from "@/engine/lib/persisted";
import { useNav } from "@/engine/components/nav-context";

export interface MyCard {
  id: string;
  /** Chapter slug, or "" for a card that belongs to no chapter. */
  chapter: string;
  front: string;
  back: string;
}

/** 0 = new, 1 = missed, 2 = knew once, 3 = mastered. */
export type Box = 0 | 1 | 2 | 3;

export interface DeckBackup {
  version: 1;
  excluded: string[];
  removed: string[];
  mine: MyCard[];
  boxes: Record<string, Box>;
  seed: number;
}

const isStr = (x: unknown): x is string => typeof x === "string";
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);

export const parseStrings = (raw: string): string[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter(isStr) : [];
  } catch {
    return [];
  }
};

export const parseMine = (raw: string): MyCard[] => {
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v.filter((c): c is MyCard => isObj(c) && isStr(c.id) && isStr(c.chapter) && isStr(c.front) && isStr(c.back));
  } catch {
    return [];
  }
};

export const parseBoxes = (raw: string): Record<string, Box> => {
  try {
    const v = JSON.parse(raw);
    if (!isObj(v)) return {};
    const out: Record<string, Box> = {};
    for (const [k, b] of Object.entries(v)) if (b === 1 || b === 2 || b === 3) out[k] = b;
    return out;
  } catch {
    return {};
  }
};

export const builtinKey = (chapter: string, id: string) => `${chapter}/${id}`;
export const mineKey = (id: string) => `mine/${id}`;

const k = (storageKey: string, name: string) => `${storageKey}:cards:${name}`;

export function useDeckState() {
  const { storageKey } = useNav();
  const [excludedRaw, setExcludedRaw] = usePersisted(k(storageKey, "excluded"));
  const [removedRaw, setRemovedRaw] = usePersisted(k(storageKey, "removed"));
  const [mineRaw, setMineRaw] = usePersisted(k(storageKey, "mine"));
  const [boxesRaw, setBoxesRaw] = usePersisted(k(storageKey, "boxes"));
  const [seedRaw, setSeedRaw] = usePersisted(k(storageKey, "seed"));

  const excluded = useMemo(() => parseStrings(excludedRaw), [excludedRaw]);
  const removed = useMemo(() => parseStrings(removedRaw), [removedRaw]);
  const mine = useMemo(() => parseMine(mineRaw), [mineRaw]);
  const boxes = useMemo(() => parseBoxes(boxesRaw), [boxesRaw]);
  const seed = Number(seedRaw) || 0;

  const setExcluded = useCallback((v: string[]) => setExcludedRaw(v.length ? JSON.stringify(v) : ""), [setExcludedRaw]);
  const setRemoved = useCallback((v: string[]) => setRemovedRaw(v.length ? JSON.stringify(v) : ""), [setRemovedRaw]);
  const setMine = useCallback((v: MyCard[]) => setMineRaw(v.length ? JSON.stringify(v) : ""), [setMineRaw]);
  const setBoxes = useCallback((v: Record<string, Box>) => setBoxesRaw(Object.keys(v).length ? JSON.stringify(v) : ""), [setBoxesRaw]);
  const setSeed = useCallback((v: number) => setSeedRaw(v ? String(v) : ""), [setSeedRaw]);

  /** Moves one card between boxes. Missed -> box 1. Knew it -> 0 or 1 becomes 2, 2 becomes 3. */
  const grade = useCallback(
    (key: string, knew: boolean) => {
      const cur = boxes[key] ?? 0;
      const next: Box = !knew ? 1 : cur >= 2 ? 3 : 2;
      setBoxes({ ...boxes, [key]: next });
    },
    [boxes, setBoxes],
  );

  const backup = useCallback(
    (): DeckBackup => ({ version: 1, excluded, removed, mine, boxes, seed }),
    [excluded, removed, mine, boxes, seed],
  );

  /** Returns an error message, or null when the file was applied. */
  const restore = useCallback(
    (data: unknown): string | null => {
      if (!isObj(data) || data.version !== 1) return "This file is not a cards backup (version 1).";
      setExcluded(Array.isArray(data.excluded) ? data.excluded.filter(isStr) : []);
      setRemoved(Array.isArray(data.removed) ? data.removed.filter(isStr) : []);
      setMine(parseMine(JSON.stringify(data.mine ?? [])));
      setBoxes(parseBoxes(JSON.stringify(data.boxes ?? {})));
      setSeed(typeof data.seed === "number" ? data.seed : 0);
      return null;
    },
    [setExcluded, setRemoved, setMine, setBoxes, setSeed],
  );

  const resetProgress = useCallback(() => setBoxes({}), [setBoxes]);

  return { excluded, removed, mine, boxes, seed, setExcluded, setRemoved, setMine, setSeed, grade, backup, restore, resetProgress };
}

/** Adds a card from outside the Cards page (the "Add to cards" button on a quiz question). Returns false if it already exists. */
export function addMyCardFromQuiz(storageKey: string, card: Omit<MyCard, "id"> & { id: string }): boolean {
  const key = k(storageKey, "mine");
  const list = parseMine(readKey(key));
  if (list.some((c) => c.id === card.id)) return false;
  writeKey(key, JSON.stringify([...list, card]));
  return true;
}

export function hasMyCard(storageKey: string, id: string): boolean {
  return parseMine(readKey(k(storageKey, "mine"))).some((c) => c.id === id);
}

/** Next free id for a hand-written card: u1, u2, ... */
export function nextMineId(mine: MyCard[]): string {
  const n = mine.reduce((max, c) => {
    const m = /^u(\d+)$/.exec(c.id);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  return `u${n + 1}`;
}

/** Mulberry32: tiny seeded PRNG, so a shuffle is repeatable from its seed. */
export function seededShuffle<T>(items: T[], seed: number): T[] {
  if (!seed) return items;
  const out = [...items];
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
