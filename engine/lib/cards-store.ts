"use client";
// LOCKED (engine zone). Deck state for the global Cards page, kept in localStorage (no backend):
//  - excluded: chapters left out of the deck       - removed: built-in cards hidden by the learner
//  - mine: cards the learner wrote                 - boxes: Leitner box per card (no clock, fully deterministic)
//  - times: when each card was last graded (only used to merge a backup: the newer box wins)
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
  /** Missing in older backups. */
  times: Record<string, number>;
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

export const parseTimes = (raw: string): Record<string, number> => {
  try {
    const v = JSON.parse(raw);
    return isObj(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === "number")) : {};
  } catch {
    return {};
  }
};

/** Reads a backup file. Unknown or damaged entries are dropped; null when it is not a cards backup at all. */
export function parseBackup(data: unknown): DeckBackup | null {
  if (!isObj(data) || data.version !== 1) return null;
  return {
    version: 1,
    excluded: Array.isArray(data.excluded) ? data.excluded.filter(isStr) : [],
    removed: Array.isArray(data.removed) ? data.removed.filter(isStr) : [],
    mine: parseMine(JSON.stringify(data.mine ?? [])),
    boxes: parseBoxes(JSON.stringify(data.boxes ?? {})),
    times: parseTimes(JSON.stringify(data.times ?? {})),
    seed: typeof data.seed === "number" ? data.seed : 0,
  };
}

/**
 * Adds a backup to the current deck without losing anything. Chapter choices and card order stay as they are here.
 * - Own cards: union by id. Ids are short (u1, u2...), so two devices can use the same id for different cards:
 *   then both are kept and the imported one gets a new id.
 * - Progress: the box graded last wins. Without dates (older backups), the higher box wins.
 */
export function mergeBackup(current: DeckBackup, file: DeckBackup): DeckBackup {
  const mine = [...current.mine];
  const boxes = { ...current.boxes };
  const times = { ...current.times };
  const newKey = new Map<string, string>();
  const same = (a: MyCard, b: MyCard) => a.chapter === b.chapter && a.front === b.front && a.back === b.back;

  for (const card of file.mine) {
    let id = card.id;
    const clash = mine.find((c) => c.id === id);
    if (!clash) mine.push(card);
    else if (!same(clash, card)) {
      const twin = mine.find((c) => same(c, card));
      id = twin?.id ?? nextMineId([...mine, ...file.mine]);
      if (!twin) mine.push({ ...card, id });
    }
    newKey.set(mineKey(card.id), mineKey(id));
  }

  for (const [fileKey, box] of Object.entries(file.boxes)) {
    const key = newKey.get(fileKey) ?? fileKey;
    const theirs = file.times[fileKey] ?? 0;
    const ours = times[key] ?? 0;
    const here = boxes[key] ?? 0;
    if (here === 0 || theirs > ours || (theirs === ours && box > here)) {
      boxes[key] = box;
      if (theirs) times[key] = theirs;
    }
  }
  return { ...current, removed: [...new Set([...current.removed, ...file.removed])], mine, boxes, times };
}

export interface DeckChange {
  added: number;
  removed: number;
  changed: number;
}

/** What going from one deck to another adds, removes and changes. Shown before an import. */
export function compareDecks(from: DeckBackup, to: DeckBackup): { mine: DeckChange; hidden: DeckChange; progress: DeckChange } {
  const diff = (a: Map<string, string>, b: Map<string, string>): DeckChange => ({
    added: [...b.keys()].filter((id) => !a.has(id)).length,
    removed: [...a.keys()].filter((id) => !b.has(id)).length,
    changed: [...b].filter(([id, v]) => a.has(id) && a.get(id) !== v).length,
  });
  const mine = (d: DeckBackup) => new Map(d.mine.map((c) => [c.id, JSON.stringify([c.chapter, c.front, c.back])]));
  const hidden = (d: DeckBackup) => new Map(d.removed.map((id) => [id, ""]));
  const progress = (d: DeckBackup) => new Map(Object.entries(d.boxes).map(([id, b]) => [id, String(b)]));
  return { mine: diff(mine(from), mine(to)), hidden: diff(hidden(from), hidden(to)), progress: diff(progress(from), progress(to)) };
}

export const builtinKey = (chapter: string, id: string) => `${chapter}/${id}`;
export const mineKey = (id: string) => `mine/${id}`;

const k = (storageKey: string, name: string) => `${storageKey}:cards:${name}`;

export function useDeckState() {
  const { storageKey } = useNav();
  const [excludedRaw, setExcludedRaw] = usePersisted(k(storageKey, "excluded"));
  const [removedRaw, setRemovedRaw] = usePersisted(k(storageKey, "removed"));
  const [mineRaw, setMineRaw] = usePersisted(k(storageKey, "mine"));
  const [boxesRaw, setBoxesRaw] = usePersisted(k(storageKey, "boxes"));
  const [timesRaw, setTimesRaw] = usePersisted(k(storageKey, "times"));
  const [seedRaw, setSeedRaw] = usePersisted(k(storageKey, "seed"));

  const excluded = useMemo(() => parseStrings(excludedRaw), [excludedRaw]);
  const removed = useMemo(() => parseStrings(removedRaw), [removedRaw]);
  const mine = useMemo(() => parseMine(mineRaw), [mineRaw]);
  const boxes = useMemo(() => parseBoxes(boxesRaw), [boxesRaw]);
  const times = useMemo(() => parseTimes(timesRaw), [timesRaw]);
  const seed = Number(seedRaw) || 0;

  const setExcluded = useCallback((v: string[]) => setExcludedRaw(v.length ? JSON.stringify(v) : ""), [setExcludedRaw]);
  const setRemoved = useCallback((v: string[]) => setRemovedRaw(v.length ? JSON.stringify(v) : ""), [setRemovedRaw]);
  const setMine = useCallback((v: MyCard[]) => setMineRaw(v.length ? JSON.stringify(v) : ""), [setMineRaw]);
  const setBoxes = useCallback((v: Record<string, Box>) => setBoxesRaw(Object.keys(v).length ? JSON.stringify(v) : ""), [setBoxesRaw]);
  const setTimes = useCallback((v: Record<string, number>) => setTimesRaw(Object.keys(v).length ? JSON.stringify(v) : ""), [setTimesRaw]);
  const setSeed = useCallback((v: number) => setSeedRaw(v ? String(v) : ""), [setSeedRaw]);

  /** Moves one card between boxes. Missed -> box 1. Knew it -> 0 or 1 becomes 2, 2 becomes 3. */
  const grade = useCallback(
    (key: string, knew: boolean) => {
      const cur = boxes[key] ?? 0;
      const next: Box = !knew ? 1 : cur >= 2 ? 3 : 2;
      setBoxes({ ...boxes, [key]: next });
      setTimes({ ...times, [key]: Date.now() });
    },
    [boxes, times, setBoxes, setTimes],
  );

  const backup = useCallback(
    (): DeckBackup => ({ version: 1, excluded, removed, mine, boxes, times, seed }),
    [excluded, removed, mine, boxes, times, seed],
  );

  /** Replaces the whole deck (import, and undo of an import). */
  const restore = useCallback(
    (d: DeckBackup) => {
      setExcluded(d.excluded);
      setRemoved(d.removed);
      setMine(d.mine);
      setBoxes(d.boxes);
      setTimes(d.times);
      setSeed(d.seed);
    },
    [setExcluded, setRemoved, setMine, setBoxes, setTimes, setSeed],
  );

  /** Deletes an own card with its progress. Returns a function that puts both back, safe to call later and from another page. */
  const deleteMine = useCallback(
    (id: string): (() => void) => {
      const key = mineKey(id);
      const at = mine.findIndex((c) => c.id === id);
      const card = mine[at];
      if (!card) return () => {};
      const { [key]: box, ...otherBoxes } = boxes;
      const { [key]: time, ...otherTimes } = times;
      setMine(mine.filter((c) => c.id !== id));
      setBoxes(otherBoxes);
      setTimes(otherTimes);
      return () => {
        // Read again: the deck may have changed since.
        const now = parseMine(readKey(k(storageKey, "mine")));
        const free = now.some((c) => c.id === id) ? nextMineId(now) : id;
        setMine([...now.slice(0, at), { ...card, id: free }, ...now.slice(at)]);
        if (box) setBoxes({ ...parseBoxes(readKey(k(storageKey, "boxes"))), [mineKey(free)]: box });
        if (time) setTimes({ ...parseTimes(readKey(k(storageKey, "times"))), [mineKey(free)]: time });
      };
    },
    [mine, boxes, times, storageKey, setMine, setBoxes, setTimes],
  );

  const resetProgress = useCallback(() => {
    setBoxes({});
    setTimes({});
  }, [setBoxes, setTimes]);

  return { excluded, removed, mine, boxes, seed, setExcluded, setRemoved, setMine, setSeed, grade, backup, restore, deleteMine, resetProgress };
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
