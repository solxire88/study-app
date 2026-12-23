"use client";
// LOCKED (engine zone). Chapter / front / back form with a live preview, used to add and to edit an own card.
import { useRef, useState } from "react";
import { Button } from "@/engine/ui/button";
import { cn } from "@/engine/lib/utils";
import type { MyCard } from "@/engine/lib/cards-store";
import { RichText } from "./rich-text";
import type { DeckChapter } from "./cards-app";

const field =
  "mt-1.5 w-full rounded-[9px] border bg-background px-3 py-2.5 text-[15px] leading-[1.6] placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const label = "text-[13px] font-semibold";

type Values = Omit<MyCard, "id">;

export function CardForm({
  idPrefix,
  chapters,
  initial,
  submitLabel,
  submitIcon,
  onSubmit,
  onCancel,
}: {
  idPrefix: string;
  chapters: DeckChapter[];
  /** Card being edited. The form takes focus when it opens. */
  initial?: MyCard;
  submitLabel: string;
  submitIcon: React.ReactNode;
  /** Return a message to show next to the button; the form is then emptied for the next card. */
  onSubmit: (values: Values) => string | void;
  onCancel?: () => void;
}) {
  const [front, setFront] = useState(initial?.front ?? "");
  const [back, setBack] = useState(initial?.back ?? "");
  const [chapter, setChapter] = useState(initial?.chapter ?? "");
  const [status, setStatus] = useState("");
  const frontRef = useRef<HTMLTextAreaElement>(null);
  const ready = front.trim() !== "" && back.trim() !== "";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const message = onSubmit({ chapter, front: front.trim(), back: back.trim() });
    if (!message) return;
    setFront("");
    setBack("");
    setStatus(message);
    frontRef.current?.focus();
  };

  return (
    <form onSubmit={submit} className={cn("space-y-3", !initial && "mt-3 rounded-[13px] border px-4 py-4")} aria-label={initial ? "Edit card" : "Add a card"}>
      <div>
        <label htmlFor={`${idPrefix}-chapter`} className={label}>
          Chapter
        </label>
        <select id={`${idPrefix}-chapter`} value={chapter} onChange={(e) => setChapter(e.target.value)} className={cn(field, "min-h-11 cursor-pointer")}>
          <option value="">No chapter</option>
          {chapters.map((c) => (
            <option key={c.slug} value={c.slug}>
              {String(c.number).padStart(2, "0")} {c.title}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`${idPrefix}-front`} className={label}>
          Front
        </label>
        <textarea
          id={`${idPrefix}-front`}
          ref={frontRef}
          rows={2}
          autoFocus={!!initial}
          value={front}
          onChange={(e) => {
            setFront(e.target.value);
            setStatus("");
          }}
          className={cn(field, "resize-y")}
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-back`} className={label}>
          Back
        </label>
        <textarea id={`${idPrefix}-back`} rows={3} value={back} onChange={(e) => setBack(e.target.value)} className={cn(field, "resize-y")} />
      </div>
      {front.trim() || back.trim() ? (
        <div className="rounded-[9px] bg-subtle px-3.5 py-3 text-[14px]" aria-label="Preview">
          <RichText text={front} />
          {back.trim() ? (
            <div className="mt-2 border-t pt-2 text-prose">
              <RichText text={back} />
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={!ready}>
          {submitIcon}
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        ) : null}
        <span role="status" className="text-[13px] text-muted-foreground">
          {status}
        </span>
      </div>
    </form>
  );
}
