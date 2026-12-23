"use client";
// LOCKED (engine zone). One card at a time: flip, then "Missed" or "Knew it". Missed cards return later in the round.
// Boxes (Leitner): new -> missed (1) -> knew once (2) -> mastered (3). A normal round skips mastered cards.
import { useEffect, useMemo, useState } from "react";
import { Eye, RotateCcw, Shuffle, X } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { cn } from "@/engine/lib/utils";
import { dialogOpen, inField, onControl, withModifier } from "@/engine/lib/keys";
import { seededShuffle, type Box } from "@/engine/lib/cards-store";
import type { PoolCard } from "./cards-app";

type Mode = "due" | "missed" | "all";
interface Round {
  queue: string[];
  pos: number;
  knew: number;
  missed: number;
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
/** Missed cards first, then new, then learning, then mastered. */
const PRIORITY: Record<Box, number> = { 1: 0, 0: 1, 2: 2, 3: 3 };

export function CardStudy({
  pool,
  boxes,
  seed,
  setSeed,
  grade,
  onOpenDeck,
}: {
  pool: PoolCard[];
  boxes: Record<string, Box>;
  seed: number;
  setSeed: (s: number) => void;
  grade: (key: string, knew: boolean) => void;
  onOpenDeck: () => void;
}) {
  const [mode, setMode] = useState<Mode>("due");
  const [round, setRound] = useState<Round | null>(null);
  const [flipped, setFlipped] = useState(false);

  const byKey = useMemo(() => new Map(pool.map((c) => [c.key, c])), [pool]);
  const boxOf = (key: string): Box => boxes[key] ?? 0;
  const count = (f: (b: Box) => boolean) => pool.filter((c) => f(boxOf(c.key))).length;
  const nNew = count((b) => b === 0);
  const nMissed = count((b) => b === 1);
  const nLearning = count((b) => b === 2);
  const nMastered = count((b) => b === 3);
  const eligible = (m: Mode) => pool.filter((c) => (m === "all" ? true : m === "missed" ? boxOf(c.key) === 1 : boxOf(c.key) < 3));
  const sizes: Record<Mode, number> = { due: eligible("due").length, missed: eligible("missed").length, all: pool.length };

  const start = (m: Mode) => {
    const list = eligible(m);
    if (list.length === 0) return;
    const ordered = seededShuffle(list, seed)
      .map((c, i) => ({ c, i }))
      .sort((a, b) => PRIORITY[boxOf(a.c.key)] - PRIORITY[boxOf(b.c.key)] || a.i - b.i)
      .map((x) => x.c.key);
    setMode(m);
    setRound({ queue: ordered, pos: 0, knew: 0, missed: 0 });
    setFlipped(false);
  };

  // A card removed from the deck mid-round is skipped.
  useEffect(() => {
    if (round && round.pos < round.queue.length && !byKey.has(round.queue[round.pos])) {
      setRound({ ...round, pos: round.pos + 1 });
    }
  }, [round, byKey]);

  const current = round && round.pos < round.queue.length ? byKey.get(round.queue[round.pos]) : undefined;

  const answer = (knew: boolean) => {
    if (!round || !current) return;
    grade(current.key, knew);
    setRound({
      queue: knew ? round.queue : [...round.queue, current.key],
      pos: round.pos + 1,
      knew: round.knew + (knew ? 1 : 0),
      missed: round.missed + (knew ? 0 : 1),
    });
    setFlipped(false);
  };

  // Keyboard: Space flips (unless a control has focus and uses it), 1 = missed, 2 = knew it.
  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (withModifier(e) || inField(e) || dialogOpen()) return;
      // Once the answer is open, Space scrolls the page as usual.
      if (e.key === " " && !flipped && !onControl(e)) {
        e.preventDefault();
        setFlipped(true);
      }
      if (flipped && e.key === "1") answer(false);
      if (flipped && e.key === "2") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current, flipped, round]);

  if (pool.length === 0) {
    return (
      <div className="rounded-xl border border-dashed px-5 py-10 text-center text-sm text-muted-foreground">
        <p>The deck is empty.</p>
        <p className="mt-1">
          Add chapters or write your own cards in the{" "}
          <button type="button" onClick={onOpenDeck} className={cn("cursor-pointer font-semibold text-accent underline underline-offset-2", ring)}>
            Deck view
          </button>
          .
        </p>
      </div>
    );
  }

  // --- Round finished ---
  if (round && !current && round.pos >= round.queue.length) {
    return (
      <section aria-label="Round complete" className="mx-auto max-w-[560px] rounded-[13px] border px-6 py-8 text-center">
        <h2 className="text-lg font-semibold">Round complete</h2>
        <p className="mt-2 text-[15px] text-muted-foreground tabular-nums">
          {round.knew} knew it, {round.missed} missed
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={() => start("due")} disabled={sizes.due === 0}>
            <RotateCcw aria-hidden="true" />
            New round ({sizes.due})
          </Button>
          <Button variant="outline" onClick={() => start("missed")} disabled={sizes.missed === 0}>
            Review missed ({sizes.missed})
          </Button>
          <Button variant="ghost" onClick={() => setRound(null)}>
            Back to setup
          </Button>
        </div>
        {sizes.due === 0 ? <p className="mt-4 text-sm text-muted-foreground">Every card is mastered. Choose Everything to go through them again.</p> : null}
      </section>
    );
  }

  // --- Card ---
  if (round && current) {
    const total = round.queue.length;
    return (
      <section aria-label="Card" className="mx-auto max-w-[680px]">
        <div className="mb-3 flex items-center justify-between gap-3 text-[13px] text-muted-foreground tabular-nums">
          <span>
            Card {round.pos + 1} of {total}, {total - round.pos - 1} left
          </span>
          <button type="button" onClick={() => setRound(null)} className={cn("inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3 font-semibold hover:bg-subtle hover:text-foreground", ring)}>
            <X className="size-3.5" aria-hidden="true" />
            End round
          </button>
        </div>
        <div className="mb-4 h-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={round.pos} aria-label="Round progress">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out" style={{ width: `${(round.pos / total) * 100}%` }} />
        </div>

        <div className="rounded-[13px] border px-6 py-6 sm:px-8 sm:py-8">
          <p className="mb-3 text-[12.5px] text-muted-foreground">{current.chapterLabel}</p>
          <div className="min-h-[96px] text-[1.2rem] leading-[1.55] sm:text-[1.3rem]">{current.front}</div>
          {flipped ? (
            <div className="mt-5 animate-fade-up border-t pt-5 text-[1.05rem] leading-[1.65] text-prose" aria-live="polite">
              {current.back}
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          {!flipped ? (
            <Button className="min-h-12 flex-1" onClick={() => setFlipped(true)}>
              <Eye aria-hidden="true" />
              Show answer
            </Button>
          ) : (
            <>
              <Button variant="outline" className="min-h-12 flex-1" onClick={() => answer(false)}>
                Missed
                <span className="text-xs font-normal text-muted-foreground pointer-coarse:hidden">1</span>
              </Button>
              <Button className="min-h-12 flex-1" onClick={() => answer(true)}>
                Knew it
                <span className="text-xs font-normal opacity-80 pointer-coarse:hidden">2</span>
              </Button>
            </>
          )}
        </div>
        <p className="mt-3 hidden text-center text-xs text-muted-foreground sm:block pointer-coarse:hidden">Space shows the answer. Press 1 for missed, 2 for knew it.</p>
      </section>
    );
  }

  // --- Setup ---
  const modes: { id: Mode; label: string }[] = [
    { id: "due", label: "Not mastered" },
    { id: "missed", label: "Missed only" },
    { id: "all", label: "Everything" },
  ];
  return (
    <section aria-label="Start a round" className="mx-auto max-w-[560px] rounded-[13px] border px-6 py-6">
      <h2 className="text-base font-semibold">Start a round</h2>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[14px] sm:grid-cols-4 tabular-nums">
        {[
          ["New", nNew],
          ["Missed", nMissed],
          ["Learning", nLearning],
          ["Mastered", nMastered],
        ].map(([label, n]) => (
          <div key={label as string}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold">{n}</dd>
          </div>
        ))}
      </dl>

      <fieldset className="mt-5">
        <legend className="text-[13px] font-semibold">Cards</legend>
        <div className="mt-1.5 flex flex-col gap-1">
          {modes.map((m) => (
            <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[14px] hover:bg-subtle">
              <input type="radio" name="mode" checked={mode === m.id} onChange={() => setMode(m.id)} className="size-4 accent-[var(--accent)]" />
              <span className="flex-1">{m.label}</span>
              <span className="text-muted-foreground tabular-nums">{sizes[m.id]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[13px] font-semibold">Order</span>
        <div role="group" aria-label="Order" className="inline-flex rounded-[9px] bg-muted p-[3px]">
          {[
            { v: false, label: "In order" },
            { v: true, label: "Shuffled" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={(seed !== 0) === o.v}
              onClick={() => setSeed(o.v ? seed || (Date.now() % 2147483646) + 1 : 0)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center rounded-[7px] px-3.5 text-[13px]",
                ring,
                (seed !== 0) === o.v ? "bg-background font-semibold shadow-[0_1px_2px_rgba(0,0,0,.06)]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
        {seed !== 0 ? (
          <Button variant="ghost" onClick={() => setSeed((Date.now() % 2147483646) + 1)} className="text-muted-foreground">
            <Shuffle aria-hidden="true" />
            Reshuffle
          </Button>
        ) : null}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">Missed cards always come first.</p>

      <Button className="mt-6 min-h-12 w-full" onClick={() => start(mode)} disabled={sizes[mode] === 0}>
        Start round ({sizes[mode]})
      </Button>
      {sizes[mode] === 0 ? <p className="mt-2 text-center text-sm text-muted-foreground">No cards match. Choose another option.</p> : null}
    </section>
  );
}
