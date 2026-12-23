"use client";
// LOCKED (engine zone). Deck management: which chapters are in, which cards are hidden, your own cards, backup.
import { useEffect, useRef, useState } from "react";
import { Check, Download, Pencil, Plus, RotateCcw, Trash2, Undo2, Upload } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { cn } from "@/engine/lib/utils";
import { builtinKey, nextMineId, parseBackup, type DeckBackup, type useDeckState } from "@/engine/lib/cards-store";
import { toast } from "@/engine/lib/toast";
import { useNav } from "@/engine/components/nav-context";
import { CardForm } from "./card-form";
import { ImportPanel } from "./import-panel";
import { RichText } from "./rich-text";
import type { DeckChapter } from "./cards-app";

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const heading = "text-base font-semibold";

export function CardDeck({ chapters, deck }: { chapters: DeckChapter[]; deck: ReturnType<typeof useDeckState> }) {
  const { storageKey } = useNav();
  const withCards = chapters.filter((c) => c.cards.length > 0);
  const [editing, setEditing] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<DeckBackup | null>(null);
  const [status, setStatus] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLButtonElement>(null);
  const mineRef = useRef<HTMLUListElement>(null);
  const mineHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusEdit = useRef<string | null>(null);

  // After editing, focus goes back to the Edit button that opened the form.
  useEffect(() => {
    if (editing || !focusEdit.current) return;
    mineRef.current?.querySelector<HTMLElement>(`[data-edit="${CSS.escape(focusEdit.current)}"]`)?.focus();
    focusEdit.current = null;
  }, [editing]);
  const stopEditing = (id: string) => {
    focusEdit.current = id;
    setEditing(null);
  };

  const toggleChapter = (slug: string) =>
    deck.setExcluded(deck.excluded.includes(slug) ? deck.excluded.filter((s) => s !== slug) : [...deck.excluded, slug]);
  const toggleCard = (key: string) =>
    deck.setRemoved(deck.removed.includes(key) ? deck.removed.filter((k) => k !== key) : [...deck.removed, key]);

  const deleteCard = (id: string) => {
    const undo = deck.deleteMine(id);
    mineHeadingRef.current?.focus({ preventScroll: true }); // the button that had focus is gone
    toast("Card deleted.", { label: "Undo", onClick: undo });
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
      const backup = parseBackup(JSON.parse(await file.text()));
      setIncoming(backup);
      setStatus(backup ? "" : "This file is not a cards backup (version 1).");
    } catch {
      setIncoming(null);
      setStatus("That file could not be read as JSON.");
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const closeImport = () => {
    setIncoming(null);
    importRef.current?.focus();
  };
  const applyImport = (next: DeckBackup, message: string) => {
    const before = deck.backup();
    setEditing(null);
    deck.restore(next);
    closeImport();
    toast(message, { label: "Undo", onClick: () => deck.restore(before) });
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
          <h2 id="deck-mine" ref={mineHeadingRef} tabIndex={-1} className={cn(heading, "outline-none")}>
            My cards
          </h2>
          <p className="mt-1 text-[13.5px] text-muted-foreground">
            Write your own. Math works with <code>$x^2$</code>. Cards are kept on this device, so use the backup below to keep them.
          </p>
          <CardForm
            idPrefix="card"
            chapters={chapters}
            submitLabel="Add card"
            submitIcon={<Plus aria-hidden="true" />}
            onSubmit={(values) => {
              deck.setMine([...deck.mine, { id: nextMineId(deck.mine), ...values }]);
              return "Card added.";
            }}
          />

          {deck.mine.length > 0 ? (
            <ul ref={mineRef} className="mt-3 rounded-[11px] border">
              {deck.mine.map((m) => (
                <li key={m.id} className="border-b px-3.5 py-2.5 last:border-b-0">
                  {editing === m.id ? (
                    <CardForm
                      idPrefix={`edit-${m.id}`}
                      chapters={chapters}
                      initial={m}
                      submitLabel="Save"
                      submitIcon={<Check aria-hidden="true" />}
                      onSubmit={(values) => {
                        deck.setMine(deck.mine.map((c) => (c.id === m.id ? { id: m.id, ...values } : c)));
                        stopEditing(m.id);
                        toast("Card saved.");
                      }}
                      onCancel={() => stopEditing(m.id)}
                    />
                  ) : (
                    <div className="flex flex-wrap items-start gap-x-3">
                      <div className="min-w-0 flex-1 basis-48 text-[14px] leading-[1.55]">
                        <RichText text={m.front} />
                        <p className="mt-0.5 text-xs text-muted-foreground">{chapters.find((c) => c.slug === m.chapter)?.title ?? "No chapter"}</p>
                      </div>
                      <div className="-my-1 -mr-2 ml-auto flex shrink-0">
                        <Button variant="ghost" className="px-3" data-edit={m.id} onClick={() => setEditing(m.id)} aria-label={`Edit card ${m.id}`}>
                          <Pencil aria-hidden="true" />
                          Edit
                        </Button>
                        <Button variant="ghost" className="px-3" onClick={() => deleteCard(m.id)} aria-label={`Delete card ${m.id}`}>
                          <Trash2 aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}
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
            <Button ref={importRef} variant="outline" onClick={() => fileRef.current?.click()}>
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
          {incoming ? <ImportPanel current={deck.backup()} file={incoming} onApply={applyImport} onCancel={closeImport} /> : null}
          <p role="status" className="mt-2 min-h-5 text-[13px] text-muted-foreground">
            {status}
          </p>
        </section>
      </div>
    </div>
  );
}
