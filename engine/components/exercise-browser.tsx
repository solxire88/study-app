"use client";
// LOCKED (engine zone). Exercise list + opened exercise: problem on the left, numbered solution on the right.
// Shared by TD, TP and the exam page.
import { useEffect, useState } from "react";
import { Eye, EyeOff, Lightbulb } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { cn } from "@/engine/lib/utils";

export interface RenderedExercise {
  id: string;
  title: string;
  statement: React.ReactNode | null;
  hints: React.ReactNode[];
  steps: React.ReactNode[];
  finalAnswer: React.ReactNode | null;
}

export interface ExerciseGroup {
  label?: string;
  exercises: RenderedExercise[];
}

export function ExerciseBrowser({ groups }: { groups: ExerciseGroup[] }) {
  const all = groups.flatMap((g) => g.exercises);
  const [activeId, setActiveId] = useState(all[0]?.id);

  // Deep-link support: #<exercise-id>
  useEffect(() => {
    const fromHash = decodeURIComponent(window.location.hash.slice(1));
    if (fromHash && all.some((e) => e.id === fromHash)) setActiveId(fromHash);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const select = (id: string) => {
    setActiveId(id);
    window.history.replaceState(null, "", `#${encodeURIComponent(id)}`);
  };

  const active = all.find((e) => e.id === activeId) ?? all[0];
  if (!active) return null;
  let counter = 0;

  return (
    <div>
      <div className="mb-[22px] space-y-3" data-print-hide>
        {groups.map((g, gi) => (
          <div key={gi}>
            {g.label ? <p className="mb-2 text-[11px] font-semibold tracking-[0.09em] text-muted-foreground uppercase">{g.label}</p> : null}
            <ul className="flex flex-wrap gap-[9px]" aria-label={g.label ?? "Exercises"}>
              {g.exercises.map((ex) => {
                counter += 1;
                const isActive = ex.id === active.id;
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      onClick={() => select(ex.id)}
                      aria-current={isActive ? "true" : undefined}
                      title={ex.title}
                      className={cn(
                        "inline-flex min-h-11 cursor-pointer items-center rounded-[9px] border px-[15px] text-[13px] transition-[color,background-color,border-color,transform] duration-150 ease-out active:scale-[0.98]",
                        isActive
                          ? "border-accent bg-accent font-semibold text-accent-foreground"
                          : "bg-background text-foreground/75 hover:bg-subtle hover:text-foreground",
                      )}
                    >
                      Exercise {counter}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      <ExerciseView key={active.id} exercise={active} />
    </div>
  );
}

const caps = "text-[11px] font-semibold tracking-[0.09em] uppercase";

/** Solution steps arrive one after another: 50 ms apart, capped so long solutions do not drag. */
const stagger = (i: number): React.CSSProperties => ({ animationDelay: `${Math.min(i, 6) * 50}ms` });

function ExerciseView({ exercise }: { exercise: RenderedExercise }) {
  const [hintsShown, setHintsShown] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const hasSolution = exercise.steps.length > 0 || exercise.finalAnswer !== null;

  return (
    <div className="grid animate-fade-in gap-[22px] lg:grid-cols-[1fr_1.1fr] lg:items-start">
      <section aria-labelledby={`${exercise.id}-title`} className="min-w-0 rounded-[13px] border px-5 py-5 sm:px-6 sm:py-[22px]">
        <p className={cn(caps, "text-muted-foreground")}>Problem</p>
        <h2 id={`${exercise.id}-title`} className="mt-1.5 mb-3 text-base font-semibold">
          {exercise.title}
        </h2>
        <div className="text-[14.5px] leading-[1.6] text-prose">
          {exercise.statement ?? <p className="text-sm text-muted-foreground">No statement yet.</p>}
        </div>

        {exercise.hints.length > 0 ? (
          <div className="mt-5 border-t pt-4" data-print-hide>
            <ol className="space-y-2" aria-live="polite">
              {exercise.hints.slice(0, hintsShown).map((hint, i) => (
                <li key={i} className="animate-fade-up rounded-[9px] border border-accent-border bg-accent-faint px-3.5 py-2.5 text-[13.5px] leading-[1.55] text-prose">
                  <p className={cn(caps, "mb-1 text-[10.5px] text-accent")}>Hint {i + 1}</p>
                  {hint}
                </li>
              ))}
            </ol>
            {hintsShown < exercise.hints.length ? (
              <Button variant="ghost" className="mt-2 -ml-3 text-accent" onClick={() => setHintsShown((n) => n + 1)}>
                <Lightbulb aria-hidden="true" />
                {hintsShown === 0 ? "Show a hint" : "Show next hint"}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">
                  {hintsShown + 1} / {exercise.hints.length}
                </span>
              </Button>
            ) : null}
          </div>
        ) : null}
      </section>

      <section
        aria-label="Solution"
        className={cn(
          "min-w-0 rounded-[13px] border px-5 py-5 transition-colors duration-300 sm:px-6 sm:py-[22px] lg:sticky lg:top-6",
          revealed && "border-accent-border bg-accent-faint",
        )}
      >
        <div className="flex min-h-8 items-center justify-between gap-2">
          <p className={cn(caps, "transition-colors duration-300", revealed ? "text-accent" : "text-muted-foreground")}>Step-by-step solution</p>
          {revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(false)}
              className="-my-1.5 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold text-accent transition-colors hover:bg-accent-soft"
            >
              <EyeOff className="size-3.5" aria-hidden="true" />
              Hide
            </button>
          ) : null}
        </div>

        {!hasSolution ? (
          <p className="mt-3 text-sm text-muted-foreground">No solution written yet.</p>
        ) : !revealed ? (
          <div className="flex flex-col items-start gap-3 pt-4 pb-2">
            <p className="text-[13.5px] text-muted-foreground">
              Try the problem first.
              {exercise.steps.length > 0 ? ` The solution has ${exercise.steps.length} step${exercise.steps.length > 1 ? "s" : ""}.` : null}
            </p>
            <Button onClick={() => setRevealed(true)}>
              <Eye aria-hidden="true" />
              Show solution
            </Button>
          </div>
        ) : (
          <div className="mt-4">
            {exercise.steps.length > 0 ? (
              <ol className="space-y-4">
                {exercise.steps.map((step, i) => (
                  <li key={i} className="flex animate-fade-up gap-3.5" style={stagger(i)}>
                    <span
                      className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent tabular-nums"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 pt-0.5 text-[13.5px] leading-[1.6] text-prose [&_strong]:text-foreground">
                      <span className="sr-only">Step {i + 1}: </span>
                      {step}
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            {exercise.finalAnswer ? (
              <div
                className="mt-3.5 flex animate-fade-up flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[9px] border border-accent-border bg-accent-soft px-[15px] py-3"
                style={stagger(exercise.steps.length)}
              >
                <span className="text-[13px] text-muted-foreground">Final answer</span>
                <div className="font-semibold text-accent [&_p]:text-accent">{exercise.finalAnswer}</div>
              </div>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
