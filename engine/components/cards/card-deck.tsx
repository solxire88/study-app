"use client";
// LOCKED (engine zone). Deck management: which chapters are in, which cards are hidden, your own cards, backup.
import { useRef, useState } from "react";
import { Download, Plus, RotateCcw, Trash2, Undo2, Upload } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { cn } from "@/engine/lib/utils";
import { builtinKey, nextMineId, type useDeckState } from "@/engine/lib/cards-store";
import { useNav } from "@/engine/components/nav-context";
import { RichText } from "./rich-text";
import type { DeckChapter } from "./cards-app";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const field = cn("w-full rounded-[9px] border bg-background px-3 py-2.5 text-[15px] leading-[1.6] placeholder:text-muted-foreground", ring);
const heading = "text-base font-semibold";

export function CardDeck({ chapters, deck }: { chapters: DeckChapter[]; deck: ReturnType<typeof useDeckState> }) {
  const { storageKey } = useNav();
  const withCards = chapters.filter((c) => c.cards.length > 0);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [chapter, setChapter] = useState("");
  const [status, setStatus] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleChapter = (slug: string) =>
    deck.setExcluded(deck.excluded.includes(slug) ? deck.excluded.filter((s) => s !== slug) : [...deck.excluded, slug]);
  const toggleCard = (key: string) =>
    deck.setRemoved(deck.removed.includes(key) ? deck.removed.filter((k) => k !== key) : [...deck.removed, key]);

  const addCard = () => {
    if (!front.trim() || !back.trim()) return;
    deck.setMine([...deck.mine, { id: nextMineId(deck.mine), chapter, front: front.trim(), back: back.trim() }]);
    setFront("");
    setBack("");
    setStatus("Card added.");
  };

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(deck.backup(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${storageKey.replace(/^study-app:/, "") || "module"}-cards.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus("Backup downloaded.");
  };

  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const err = deck.restore(JSON.parse(await file.text()));
      setStatus(err ?? "Backup restored.");
    } catch {
      setStatus("That file could not be read as JSON.");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <div className="space-y-8">
        <section aria-labelledby="deck-chapters">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="deck-chapters" className={heading}>
              Chapters in the deck
            </h2>
            <div className="flex gap-1">
              <Button variant="ghost" onClick={() => deck.setExcluded([])}>
                All
              </Button>
              <Button variant="ghost" onClick={() => deck.setExcluded(withCards.map((c) => c.slug))}>
                None
              </Button>
            </div>
          </div>
          <ul className="mt-2">
            {chapters.map((ch) => {
              const removedHere = ch.cards.filter((c) => deck.removed.includes(builtinKey(ch.slug, c.id))).length;
              const none = ch.cards.length === 0;
              return (
                <li key={ch.slug}>
                  <label className={cn("flex min-h-11 items-center gap-3 rounded-lg px-2 text-[14px]", none ? "text-muted-foreground" : "cursor-pointer hover:bg-subtle")}>
                    <input
                      type="checkbox"
                      checked={!none && !deck.excluded.includes(ch.slug)}
                      disabled={none}
                      onChange={() => toggleChapter(ch.slug)}
                      className="size-4 accent-[var(--accent)]"
                    />
                    <span className="w-6 shrink-0 font-mono text-xs font-semibold text-muted-foreground tabular-nums">{String(ch.number).padStart(2, "0")}</span>
                    <span className="min-w-0 flex-1">{ch.title}</span>
                    <span className="shrink-0 text-[13px] text-muted-foreground tabular-nums">
                      {none ? "No cards yet" : `${ch.cards.length - removedHere} of ${ch.cards.length}`}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="deck-cards">
          <h2 id="deck-cards" className={heading}>
            Cards
          </h2>
          <p className="mt-1 text-[13.5px] text-muted-foreground">Remove a card to hide it from your rounds. You can restore it here. The course files are not changed.</p>
          {withCards.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No chapter has cards yet.</p> : null}
          <div className="mt-3 space-y-2">
            {withCards.map((ch) => (
              <details key={ch.slug} className="group rounded-[11px] border">
                <summary className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-[11px] px-3.5 text-[14px] font-semibold marker:content-none", ring)}>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums">{String(ch.number).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1">{ch.title}</span>
                  <span className="text-[13px] font-normal text-muted-foreground tabular-nums">{ch.cards.length}</span>
                </summary>
                <ul className="border-t">
                  {ch.cards.map((c) => {
                    const key = builtinKey(ch.slug, c.id);
                    const isRemoved = deck.removed.includes(key);
                    return (
                      <li key={c.id} className="flex items-start gap-3 border-b px-3.5 py-2.5 last:border-b-0">
                        <div className={cn("min-w-0 flex-1 text-[14px] leading-[1.55]", isRemoved && "text-muted-foreground line-through decoration-1")}>{c.front}</div>
                        <Button variant="ghost" onClick={() => toggleCard(key)} className="-my-1 shrink-0" aria-label={`${isRemoved ? "Restore" : "Remove"} card ${c.id}`}>
                          {isRemoved ? <Undo2 aria-hidden="true" /> : <Trash2 aria-hidden="true" />}
                          {isRemoved ? "Restore" : "Remove"}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ))}
          </div>
        </section>
      </div>

      <div className="space-y-8">
        <section aria-labelledby="deck-mine">
          <h2 id="deck-mine" className={heading}>
            My cards
          </h2>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            Write your own. Math works with <code>$x^2$</code>. Cards are kept on this device, so use the backup below to keep them.
          </p>
          <div className="mt-3 space-y-3 rounded-[13px] border px-4 py-4">
            <div>
              <label htmlFor="card-chapter" className="text-[13px] font-semibold">
                Chapter
              </label>
              <select id="card-chapter" value={chapter} onChange={(e) => setChapter(e.target.value)} className={cn(field, "mt-1.5 min-h-11 cursor-pointer")}>
                <option value="">No chapter</option>
                {chapters.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {String(c.number).padStart(2, "0")} {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="card-front" className="text-[13px] font-semibold">
                Front
              </label>
              <textarea id="card-front" rows={2} value={front} onChange={(e) => setFront(e.target.value)} className={cn(field, "mt-1.5 resize-y")} />
            </div>
            <div>
              <label htmlFor="card-back" className="text-[13px] font-semibold">
                Back
              </label>
              <textarea id="card-back" rows={3} value={back} onChange={(e) => setBack(e.target.value)} className={cn(field, "mt-1.5 resize-y")} />
            </div>
            {front.trim() || back.trim() ? (
              <div className="rounded-[9px] bg-subtle px-3.5 py-3 text-[14px]" aria-label="Preview">
                <RichText text={front} />
                {back.trim() ? <div className="mt-2 border-t pt-2 text-prose"><RichText text={back} /></div> : null}
              </div>
            ) : null}
            <Button onClick={addCard} disabled={!front.trim() || !back.trim()}>
              <Plus aria-hidden="true" />
              Add card
            </Button>
          </div>

          {deck.mine.length > 0 ? (
            <ul className="mt-3 rounded-[11px] border">
              {deck.mine.map((m) => (
                <li key={m.id} className="flex items-start gap-3 border-b px-3.5 py-2.5 last:border-b-0">
                  <div className="min-w-0 flex-1 text-[14px] leading-[1.55]">
                    <RichText text={m.front} />
                    <p className="mt-0.5 text-xs text-muted-foreground">{chapters.find((c) => c.slug === m.chapter)?.title ?? "No chapter"}</p>
                  </div>
                  <Button variant="ghost" onClick={() => deck.setMine(deck.mine.filter((x) => x.id !== m.id))} className="-my-1 shrink-0" aria-label={`Delete card ${m.id}`}>
                    <Trash2 aria-hidden="true" />
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section aria-labelledby="deck-backup">
          <h2 id="deck-backup" className={heading}>
            Backup and progress
          </h2>
          <p className="mt-1 text-[13.5px] text-muted-foreground">Your cards, removed cards, chapter choices and progress live in this browser. Export them to keep a copy or move to another device.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportFile}>
              <Download aria-hidden="true" />
              Export
            </Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload aria-hidden="true" />
              Import
            </Button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Choose a backup file" onChange={(e) => importFile(e.target.files?.[0])} />
            <Button
              variant={confirmReset ? "default" : "outline"}
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                deck.resetProgress();
                setConfirmReset(false);
                setStatus("Progress reset. Every card is new again.");
              }}
              onBlur={() => setConfirmReset(false)}
            >
              <RotateCcw aria-hidden="true" />
              {confirmReset ? "Click again to reset" : "Reset progress"}
            </Button>
          </div>
          <p role="status" className="mt-2 min-h-5 text-[13px] text-muted-foreground">
            {status}
          </p>
        </section>
      </div>
    </div>
  );
}
