"use client";
// EXTENSION ZONE widget: reveal a worked example one step at a time.
//
// Usage in MDX (each <Step> on its own lines, blank lines around Markdown inside):
//   <StepReveal title="One update by hand">
//   <Step title="Compute the gradient">
//   $\partial L / \partial w = 2(\hat y - y)x$
//   </Step>
//   <Step>...</Step>
//   </StepReveal>
//
// Steps are counted from the DOM (not React children) so it works with server-rendered MDX.
import { useEffect, useRef, useState } from "react";

export interface StepRevealProps {
  title?: string;
  children?: React.ReactNode;
}

export function StepReveal({ title, children }: StepRevealProps) {
  const listRef = useRef<HTMLOListElement>(null);
  const [shown, setShown] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const steps = listRef.current?.querySelectorAll<HTMLElement>(":scope > [data-step]") ?? [];
    setTotal(steps.length);
    steps.forEach((el, i) => {
      el.hidden = i >= shown;
    });
  }, [shown]);

  const allShown = total > 0 && shown >= total;

  return (
    <section data-widget className="my-[18px] rounded-xl border border-accent-border bg-accent-faint" aria-label={title ?? "Step-by-step example"}>
      <p className="!m-0 flex items-center gap-2 px-[18px] pt-4 text-[13px] font-semibold !text-accent">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[15px] fill-none stroke-current stroke-2">
          <path d="M5 3l14 9-14 9V3z" />
        </svg>
        {title ?? "Step by step"}
      </p>
      <ol
        ref={listRef}
        data-ready={total > 0 ? "" : undefined}
        className="m-0 list-none space-y-3 px-[18px] py-4 [counter-reset:step] [&:not([data-ready])>[data-step]:not(:first-child)]:hidden"
      >
        {children}
      </ol>
      <div className="flex flex-wrap items-center gap-2 border-t border-accent-border px-[18px] py-2">
        <button
          type="button"
          onClick={() => setShown((s) => Math.min(s + 1, total))}
          disabled={allShown}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-[9px] bg-accent px-4 text-[13.5px] font-semibold text-accent-foreground disabled:cursor-default disabled:opacity-50"
        >
          {allShown ? "All steps shown" : "Next step"}
        </button>
        {shown > 1 ? (
          <button
            type="button"
            onClick={() => setShown(1)}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-[9px] px-3 text-[13.5px] text-muted-foreground hover:bg-accent-soft hover:text-foreground"
          >
            Reset
          </button>
        ) : null}
        <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {Math.min(shown, total || 1)} / {total || "…"}
        </span>
      </div>
    </section>
  );
}

export interface StepProps {
  title?: string;
  children?: React.ReactNode;
}

export function Step({ title, children }: StepProps) {
  return (
    <li
      data-step=""
      className="relative pl-10 [counter-increment:step] before:absolute before:top-0.5 before:left-0 before:flex before:size-[26px] before:items-center before:justify-center before:rounded-full before:bg-accent-soft before:text-[13px] before:font-bold before:text-accent before:content-[counter(step)]"
    >
      {title ? <p className="!mt-0.5 !mb-1 font-semibold !text-foreground">{title}</p> : null}
      <div className="doc-tight">{children}</div>
    </li>
  );
}
