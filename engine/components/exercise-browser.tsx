"use client";
// LOCKED (engine zone). Exercise picker + opened exercise, shared by TD, TP and the exam page.
//
// Layout: a sticky list of exercises (a dropdown on small screens), then the problem and a
// "hints and solution" column. Three layouts (side by side, stacked, focus) are remembered per device.
// Per-exercise marks (done / revisit) live in localStorage. No backend.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bookmark, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, EyeOff, Lightbulb, Link2 } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { cn, hashId } from "@/engine/lib/utils";
import { toast } from "@/engine/lib/toast";
import { dialogOpen, inSideScroller, inWidget, onControl, withModifier } from "@/engine/lib/keys";
import { usePersisted, usePersistedMap } from "@/engine/lib/persisted";
import { useNav } from "@/engine/components/nav-context";
import { useRememberPlace } from "@/engine/components/continue";
import { CopyButton, copyText } from "@/engine/components/code-block";

export interface RenderedExercise {
  id: string;
  /** Storage id of the done / revisit mark: the same exercise has the same one on its TD page and on the exam page. */
  markId: string;
  title: string;
  statement: React.ReactNode | null;
  hints: React.ReactNode[];
  steps: React.ReactNode[];
  finalAnswer: React.ReactNode | null;
  /** Raw MDX of the final answer, used by the "Copy answer" button. */
  finalAnswerSource?: string;
}

export interface ExerciseGroup {
  label?: string;
  exercises: RenderedExercise[];
}

type Layout = "side" | "stacked" | "focus";
type Mark = "done" | "revisit";

const LAYOUTS: { id: Layout; label: string; wideOnly?: boolean }[] = [
  { id: "side", label: "Side by side", wideOnly: true },
  { id: "stacked", label: "Stacked" },
  { id: "focus", label: "Focus" },
];

const card = "min-w-0 rounded-[13px] border px-5 py-5 sm:px-6 sm:py-6";
const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Side by side needs the lg breakpoint; below it the page is stacked whatever the saved choice is. */
const WIDE = "(min-width: 64rem)";
function useWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", cb);
      return () => query.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

function MarkIcon({ mark, className }: { mark: string; className?: string }) {
  if (mark === "done") return <Check className={cn("size-4 text-accent", className)} aria-label="Done" />;
  if (mark === "revisit") return <Bookmark className={cn("size-4 text-accent", className)} aria-label="Revisit later" />;
  return null;
}

export function ExerciseBrowser({ groups, kind }: { groups: ExerciseGroup[]; kind: "td" | "tp" | "exam" }) {
  const { storageKey } = useNav();
  const base = `${storageKey}:ex:`;
  const all = groups.flatMap((g) => g.exercises);
  const [activeId, setActiveId] = useState(all[0]?.id);
  const topRef = useRef<HTMLDivElement>(null);
  const [layoutRaw, setLayout] = usePersisted(`${storageKey}:ex-layout`);
  const layout: Layout = layoutRaw === "stacked" || layoutRaw === "focus" ? layoutRaw : "side";
  const wide = useWide();
  const selectedLayout: Layout = layout === "side" && !wide ? "stacked" : layout;
  const marks = usePersistedMap(base, all.map((e) => e.markId));
  const remember = useRememberPlace();

  // The address bar decides which exercise is open (#<exercise-id>): on load, when it is edited, and on Back / Forward.
  useEffect(() => {
    const sync = () => {
      const id = hashId();
      if (!id) setActiveId(all[0]?.id);
      else if (all.some((e) => e.id === id)) setActiveId(id);
    };
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const index = Math.max(0, all.findIndex((e) => e.id === activeId));
  const active = all[index];
  const prev = all[index - 1];
  const next = all[index + 1];

  // "Continue" on the home page returns to this exercise.
  useEffect(() => {
    const id = hashId();
    if (!id) remember();
    else if (active && id === active.id) remember(id, active.title);
  }, [active, remember]);

  const select = (id: string, scrollToTop = false) => {
    if (id === active.id) return;
    const hash = `#${encodeURIComponent(id)}`;
    try {
      window.history.pushState(null, "", hash); // Back returns to the previous exercise
    } catch {
      window.location.hash = hash; // some browsers limit how often pushState may be called
    }
    setActiveId(id);
    if (scrollToTop) topRef.current?.scrollIntoView({ block: "start" });
  };

  // Left / right arrows move between exercises, unless the focused element has its own use for them.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      if (e.shiftKey || withModifier(e) || onControl(e) || inWidget(e) || inSideScroller(e) || dialogOpen()) return;
      if (e.key === "ArrowLeft" && prev) select(prev.id, true);
      if (e.key === "ArrowRight" && next) select(next.id, true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prev?.id, next?.id]);

  if (!active) return null;

  const doneCount = all.filter((e) => marks[e.markId] === "done").length;
  const noun = kind === "tp" ? "Tasks" : "Exercises";
  let counter = 0;
  const numbered = groups.map((g) => ({ ...g, items: g.exercises.map((ex) => ({ ex, n: ++counter })) }));

  return (
    <div ref={topRef} className="scroll-mt-4">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2" data-print-hide>
        <p className="text-[13px] text-muted-foreground tabular-nums">
          {noun}: {doneCount} of {all.length} done
        </p>
        <div role="group" aria-label="Layout" className="inline-flex rounded-[9px] bg-muted p-[3px]">
          {LAYOUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={selectedLayout === l.id}
              onClick={() => setLayout(l.id)}
              className={cn(
                "min-h-11 cursor-pointer items-center justify-center rounded-[7px] px-3.5 text-[13px]",
                ring,
                l.wideOnly ? "hidden lg:inline-flex" : "inline-flex",
                selectedLayout === l.id ? "bg-background font-semibold shadow-[0_1px_2px_rgba(0,0,0,.06)]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[232px_minmax(0,1fr)] xl:items-start xl:gap-8 print:block">
        {/* Small screens: dropdown. */}
        <div className="xl:hidden" data-print-hide>
          <label htmlFor="exercise-select" className="sr-only">
            Choose {noun.toLowerCase().replace(/s$/, "")}
          </label>
          <select
            id="exercise-select"
            value={active.id}
            onChange={(e) => select(e.target.value)}
            className={cn("min-h-11 w-full cursor-pointer rounded-[9px] border bg-background px-3 text-[14px]", ring)}
          >
            {numbered.map((g, gi) => {
              const options = g.items.map(({ ex, n }) => (
                <option key={ex.id} value={ex.id}>
                  {n}. {ex.title}
                  {marks[ex.markId] === "done" ? " (done)" : marks[ex.markId] === "revisit" ? " (revisit)" : ""}
                </option>
              ));
              return g.label ? (
                <optgroup key={gi} label={g.label}>
                  {options}
                </optgroup>
              ) : (
                options
              );
            })}
          </select>
        </div>

        {/* Wide screens: sticky list with titles and marks. */}
        <nav aria-label={noun} className="hidden xl:sticky xl:top-6 xl:block xl:max-h-[calc(100dvh-3rem)] xl:overflow-y-auto" data-print-hide>
          {numbered.map((g, gi) => (
            <div key={gi} className={gi > 0 ? "mt-4" : undefined}>
              {g.label ? <p className="mb-1.5 px-2 text-[12px] font-semibold text-muted-foreground">{g.label}</p> : null}
              <ul>
                {g.items.map(({ ex, n }) => {
                  const isActive = ex.id === active.id;
                  return (
                    <li key={ex.id}>
                      <button
                        type="button"
                        onClick={() => select(ex.id)}
                        aria-current={isActive ? "true" : undefined}
                        className={cn(
                          "flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-[9px] px-2.5 py-2.5 text-left text-[13.5px] leading-snug transition-colors",
                          ring,
                          isActive ? "bg-accent-soft font-semibold text-accent" : "text-foreground/80 hover:bg-subtle hover:text-foreground",
                        )}
                      >
                        <span className="w-5 shrink-0 text-right text-muted-foreground tabular-nums">{n}</span>
                        <span className="min-w-0 flex-1">{ex.title}</span>
                        <span className="mt-0.5 size-4 shrink-0">
                          <MarkIcon mark={marks[ex.markId]} />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="min-w-0">
          <ExerciseView key={active.id} exercise={active} base={base} layout={layout} />

          <nav aria-label="Previous and next" className="mt-6 flex items-center justify-between gap-3" data-print-hide>
            {prev ? (
              <Button variant="outline" onClick={() => select(prev.id, true)} className="min-w-0 justify-start">
                <ChevronLeft aria-hidden="true" />
                <span className="truncate">Previous</span>
              </Button>
            ) : (
              <span />
            )}
            <span className="hidden text-xs text-muted-foreground sm:inline pointer-coarse:hidden">Use the left and right arrow keys</span>
            {next ? (
              <Button variant="outline" onClick={() => select(next.id, true)} className="min-w-0 justify-end">
                <span className="truncate">Next</span>
                <ChevronRight aria-hidden="true" />
              </Button>
            ) : (
              <span />
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}

/** "$x$", "$$x$$" or "`x`" -> "x", so the copied text pastes cleanly. */
function plainAnswer(src: string | undefined): string {
  if (!src) return "";
  return src.trim().replace(/^(\$\$|\$|`)([\s\S]*?)\1$/, "$2").trim();
}

function ExerciseView({ exercise, base, layout }: { exercise: RenderedExercise; base: string; layout: Layout }) {
  const [hintsShown, setHintsShown] = useState(0);
  const [stage, setStage] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [focusOpen, setFocusOpen] = useState(false);
  const [mark, setMark] = usePersisted(`${base}${exercise.markId}`);

  const total = exercise.steps.length;
  const hasAnswer = exercise.finalAnswer !== null;
  const max = total + (hasAnswer ? 1 : 0);
  const started = stage > 0;
  const side = layout === "side";
  const helpVisible = layout !== "focus" || focusOpen;
  const nextLabel = stage < total ? "Next step" : "Show final answer";

  const toggleMark = (m: Mark) => setMark(mark === m ? "" : m);

  const copyLink = async () => {
    const ok = await copyText(`${window.location.origin}${window.location.pathname}#${encodeURIComponent(exercise.id)}`);
    if (ok) toast("Link to this exercise copied.");
  };

  const markBtn = (m: Mark, label: string, icon: React.ReactNode) => (
    <Button variant={mark === m ? "soft" : "outline"} aria-pressed={mark === m} onClick={() => toggleMark(m)}>
      {icon}
      {label}
    </Button>
  );

  return (
    <div
      className={cn(
        "grid animate-fade-in gap-5 print:block print:space-y-5",
        side && "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start",
        layout === "focus" && "mx-auto max-w-[780px]",
      )}
    >
      <section
        aria-labelledby={`${exercise.id}-title`}
        className={cn(card, side && "lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto", "print:static print:max-h-none print:overflow-visible")}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={`${exercise.id}-title`} className="min-w-0 text-[17px] leading-snug font-semibold">
            {exercise.title}
          </h2>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            aria-controls={`${exercise.id}-body`}
            data-print-hide
            className={cn(
              "-mt-2.5 -mr-2 inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:bg-subtle hover:text-foreground",
              ring,
            )}
          >
            {collapsed ? <ChevronDown className="size-4" aria-hidden="true" /> : <ChevronUp className="size-4" aria-hidden="true" />}
            {collapsed ? "Expand" : "Collapse"}
          </button>
        </div>

        <div id={`${exercise.id}-body`} hidden={collapsed} className="print:!block">
          <div className="mt-3 text-base leading-[1.7] text-prose">
            {exercise.statement ?? <p className="text-sm text-muted-foreground">No statement yet.</p>}
          </div>

        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t pt-4" data-print-hide>
          {markBtn("done", "Done", <Check aria-hidden="true" />)}
          {markBtn("revisit", "Revisit later", <Bookmark aria-hidden="true" />)}
          <Button variant="ghost" onClick={copyLink} className="text-muted-foreground">
            <Link2 aria-hidden="true" />
            Copy link
          </Button>
        </div>
      </section>

      {!helpVisible ? (
        <div data-print-hide>
          <Button variant="outline" className="w-full" onClick={() => setFocusOpen(true)}>
            <Lightbulb aria-hidden="true" />
            Open hints and solution
          </Button>
        </div>
      ) : null}

      <section
        aria-label="Hints and solution"
        className={cn(card, "transition-colors duration-300", started && "border-accent-border bg-accent-faint", !helpVisible && "hidden print:block")}
      >
        {exercise.hints.length > 0 ? (
          <div className="mb-5 border-b pb-5">
            <h3 className="text-[15px] font-semibold">Hints</h3>
            <ol className="mt-2.5 flex flex-col gap-2" aria-live="polite">
              {exercise.hints.map((hint, i) => (
                <li
                  key={i}
                  className={cn(
                    "rounded-[9px] border border-accent-border bg-accent-faint px-3.5 py-3 text-[15px] leading-[1.6] text-prose",
                    i < hintsShown ? "block animate-fade-up" : "hidden print:block",
                  )}
                >
                  <p className="mb-1 text-[13px] font-semibold text-accent">Hint {i + 1}</p>
                  {hint}
                </li>
              ))}
            </ol>
            {hintsShown < exercise.hints.length ? (
              <Button variant="ghost" className="mt-2 -ml-3 text-accent" onClick={() => setHintsShown((n) => n + 1)} data-print-hide>
                <Lightbulb aria-hidden="true" />
                {hintsShown === 0 ? "Show a hint" : "Show next hint"}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">
                  {hintsShown + 1} / {exercise.hints.length}
                </span>
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="flex min-h-8 items-center justify-between gap-2">
          <h3 className={cn("text-[15px] font-semibold transition-colors duration-300", started && "text-accent")}>Solution</h3>
          {started ? (
            <button
              type="button"
              onClick={() => setStage(0)}
              data-print-hide
              className={cn("-my-1.5 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold text-accent transition-colors hover:bg-accent-soft", ring)}
            >
              <EyeOff className="size-3.5" aria-hidden="true" />
              Hide
            </button>
          ) : null}
        </div>

        {max === 0 ? <p className="mt-3 text-sm text-muted-foreground">No solution written yet.</p> : null}

        {max > 0 && !started ? (
          <p className="mt-2 text-sm text-muted-foreground" data-print-hide>
            Try the problem first.
            {total > 0 ? ` The solution has ${total} step${total > 1 ? "s" : ""}.` : null}
          </p>
        ) : null}

        {total > 0 ? (
          <ol className="mt-4 flex flex-col gap-4 print:mt-3" aria-live="polite">
            {exercise.steps.map((step, i) => (
              <li key={i} className={cn("gap-3.5", i < stage ? "flex animate-fade-up" : "hidden print:flex")}>
                <span
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-[13px] font-semibold text-accent tabular-nums"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.5 text-[15px] leading-[1.7] text-prose [&_strong]:text-foreground">
                  <span className="sr-only">Step {i + 1}: </span>
                  {step}
                </div>
              </li>
            ))}
          </ol>
        ) : null}

        {hasAnswer ? (
          <div
            className={cn(
              "mt-4 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[9px] border border-accent-border bg-accent-soft py-2 pr-2 pl-4",
              stage > total ? "flex animate-fade-up" : "hidden print:flex",
            )}
          >
            <span className="text-sm text-muted-foreground">Final answer</span>
            <div className="ml-auto flex items-center gap-1">
              <div className="text-[15px] font-semibold text-accent [&_p]:text-accent">{exercise.finalAnswer}</div>
              <CopyButton text={plainAnswer(exercise.finalAnswerSource)} label="Copy answer" message="Answer copied." className="hover:bg-accent-faint" />
            </div>
          </div>
        ) : null}

        {max > 0 && stage < max ? (
          <div className="mt-4 flex flex-wrap gap-2" data-print-hide>
            <Button onClick={() => setStage((s) => Math.min(s + 1, max))}>
              {nextLabel}
              {stage < total ? <span className="text-xs font-normal tabular-nums opacity-80">{stage + 1} / {total}</span> : null}
            </Button>
            <Button variant="outline" onClick={() => setStage(max)}>
              Show all
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
