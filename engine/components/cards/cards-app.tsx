"use client";
// LOCKED (engine zone). Global flashcard deck for the whole module: Study view + Deck view.
// Built-in cards come from content/chapters/<slug>/cards.json (compiled on the server).
// Everything the learner changes (chapters in the deck, removed cards, own cards, progress) stays in localStorage.
import { useMemo, useState } from "react";
import { cn } from "@/engine/lib/utils";
import { useDeckState, builtinKey, mineKey } from "@/engine/lib/cards-store";
import { RichText } from "./rich-text";
import { CardStudy } from "./card-study";
import { CardDeck } from "./card-deck";

export interface DeckCard {
  id: string;
  front: React.ReactNode;
  back: React.ReactNode;
}

export interface DeckChapter {
  slug: string;
  title: string;
  number: number;
  cards: DeckCard[];
}

/** A card that is currently part of the deck. */
export interface PoolCard {
  key: string;
  chapterLabel: string;
  front: React.ReactNode;
  back: React.ReactNode;
}

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function CardsApp({ chapters }: { chapters: DeckChapter[] }) {
  const deck = useDeckState();
  const [view, setView] = useState<"study" | "deck">("study");

  const pool = useMemo<PoolCard[]>(() => {
    const out: PoolCard[] = [];
    for (const ch of chapters) {
      if (deck.excluded.includes(ch.slug)) continue;
      for (const c of ch.cards) {
        const key = builtinKey(ch.slug, c.id);
        if (deck.removed.includes(key)) continue;
        out.push({ key, chapterLabel: `${String(ch.number).padStart(2, "0")} ${ch.title}`, front: c.front, back: c.back });
      }
    }
    for (const m of deck.mine) {
      const ch = chapters.find((c) => c.slug === m.chapter);
      if (m.chapter && deck.excluded.includes(m.chapter)) continue;
      out.push({
        key: mineKey(m.id),
        chapterLabel: ch ? `${String(ch.number).padStart(2, "0")} ${ch.title}` : "My cards",
        front: <RichText text={m.front} />,
        back: <RichText text={m.back} />,
      });
    }
    return out;
  }, [chapters, deck.excluded, deck.removed, deck.mine]);

  const chaptersInDeck = chapters.filter((c) => c.cards.length > 0 && !deck.excluded.includes(c.slug)).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-muted-foreground tabular-nums">
          {pool.length} card{pool.length === 1 ? "" : "s"} in the deck, from {chaptersInDeck} chapter{chaptersInDeck === 1 ? "" : "s"}
        </p>
        <div role="group" aria-label="View" className="inline-flex rounded-[9px] bg-muted p-[3px]">
          {(["study", "deck"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                "inline-flex min-h-10 min-w-20 cursor-pointer items-center justify-center rounded-[7px] px-4 text-[13px]",
                ring,
                view === v ? "bg-background font-semibold shadow-[0_1px_2px_rgba(0,0,0,.06)]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {v === "study" ? "Study" : "Deck"}
            </button>
          ))}
        </div>
      </div>

      {view === "study" ? (
        <CardStudy pool={pool} boxes={deck.boxes} seed={deck.seed} setSeed={deck.setSeed} grade={deck.grade} onOpenDeck={() => setView("deck")} />
      ) : (
        <CardDeck chapters={chapters} deck={deck} />
      )}
    </div>
  );
}
