"use client";
// LOCKED (engine zone). Shown after choosing a backup file: what would change, then Merge (default) or Replace.
import { useEffect, useRef, useState } from "react";
import { Button } from "@/engine/ui/button";
import { compareDecks, mergeBackup, type DeckBackup, type DeckChange } from "@/engine/lib/cards-store";

type Mode = "merge" | "replace";

function summary({ added, removed, changed }: DeckChange): string {
  const parts = [added && `${added} added`, removed && `${removed} removed`, changed && `${changed} changed`].filter(Boolean);
  return parts.length ? parts.join(", ") : "No change";
}

export function ImportPanel({
  current,
  file,
  onApply,
  onCancel,
}: {
  current: DeckBackup;
  file: DeckBackup;
  onApply: (next: DeckBackup, message: string) => void;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<Mode>("merge");
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), [file]);

  const options: { id: Mode; label: string; help: string; next: DeckBackup }[] = [
    { id: "merge", label: "Merge", help: "Keeps everything here and adds what is in the file. The latest progress of each card wins.", next: mergeBackup(current, file) },
    { id: "replace", label: "Replace", help: "Makes the deck the same as the file, chapter choices and order included. Anything not in the file is removed.", next: file },
  ];
  const chosen = options.find((o) => o.id === mode)!;

  return (
    <section aria-labelledby="import-title" className="mt-4 animate-fade-up rounded-[13px] border px-4 py-4">
      <h3 id="import-title" ref={headingRef} tabIndex={-1} className="text-[14.5px] font-semibold outline-none">
        Import this backup?
      </h3>
      <p className="mt-1 text-[13.5px] text-muted-foreground tabular-nums">
        The file holds {file.mine.length} own card{file.mine.length === 1 ? "" : "s"}, {file.removed.length} hidden card{file.removed.length === 1 ? "" : "s"} and progress on{" "}
        {Object.keys(file.boxes).length} card{Object.keys(file.boxes).length === 1 ? "" : "s"}.
      </p>
      <fieldset className="mt-3 space-y-2">
        <legend className="sr-only">How to import</legend>
        {options.map((o) => {
          const change = compareDecks(current, o.next);
          return (
            <label key={o.id} className="flex cursor-pointer items-start gap-3 rounded-[11px] border px-3.5 py-3 hover:bg-subtle has-checked:border-accent has-checked:bg-accent-faint">
              <input type="radio" name="import-mode" checked={mode === o.id} onChange={() => setMode(o.id)} className="mt-1 size-4 accent-[var(--accent)]" />
              <span className="min-w-0 flex-1 text-[13.5px]">
                <span className="block text-[14px] font-semibold">{o.label}</span>
                <span className="block text-muted-foreground">{o.help}</span>
                <span className="mt-1.5 block tabular-nums">
                  <span className="block">Own cards: {summary(change.mine)}</span>
                  <span className="block">Hidden cards: {summary(change.hidden)}</span>
                  <span className="block">Progress: {summary(change.progress)}</span>
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => onApply(chosen.next, mode === "merge" ? "Backup merged." : "Deck replaced by the backup.")}>{chosen.label}</Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </section>
  );
}
