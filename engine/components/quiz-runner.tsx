"use client";
// LOCKED (engine zone). One question per screen, instant feedback, score at the end.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, CircleCheck, CircleX, Layers, RotateCcw, X } from "lucide-react";
import { Button } from "@/engine/ui/button";
import { cn } from "@/engine/lib/utils";
import { MarkDoneButton } from "./actions";
import { useNav } from "./nav-context";
import { addMyCardFromQuiz, hasMyCard } from "@/engine/lib/cards-store";

export interface RenderedQuestion {
  id: string;
  prompt: React.ReactNode;
  choices: React.ReactNode[];
  answerIndex: number;
  explanation: React.ReactNode | null;
  /** Raw MDX, used by "Add to cards". */
  promptSource: string;
  answerSource: string;
  explanationSource?: string;
}

const LETTERS = "ABCDEFGHIJ";

export function QuizRunner({
  slug,
  questions,
  eyebrow,
  nextHref,
  nextLabel,
}: {
  slug: string;
  questions: RenderedQuestion[];
  eyebrow?: string;
  nextHref?: string;
  nextLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  const { storageKey } = useNav();
  const [, bump] = useState(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index, finished]);

  const total = questions.length;
  const q = questions[index];
  const answered = selected !== null;
  const progress = finished ? 1 : (index + (answered ? 1 : 0)) / total;

  const choose = (i: number) => {
    if (answered) return;
    setSelected(i);
    if (i === q.answerIndex) setScore((s) => s + 1);
  };

  const next = () => {
    if (index + 1 >= total) setFinished(true);
    else {
      setIndex(index + 1);
      setSelected(null);
    }
  };

  const restart = () => {
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <div className="mb-6">
        {eyebrow ? <div className="mb-2.5 text-[12.5px] text-muted-foreground">{eyebrow}</div> : null}
        <div className="flex items-center gap-3">
          <span className="shrink-0 text-[13px] font-semibold text-foreground/80">
            {finished ? (
              "Finished"
            ) : (
              <>
                Question <span className="tabular-nums">{index + 1}</span> of <span className="tabular-nums">{total}</span>
              </>
            )}
          </span>
          <div className="h-1.5 w-full max-w-[200px] overflow-hidden rounded bg-border" aria-hidden="true">
            <div className="h-full rounded bg-accent transition-[width] duration-500 ease-out" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      </div>

      {finished ? (
        <section aria-labelledby="quiz-result" className="animate-fade-up rounded-[13px] border p-6 sm:p-8">
          <h1 id="quiz-result" ref={headingRef} tabIndex={-1} className="text-[13px] font-semibold text-muted-foreground outline-none">
            Your score
          </h1>
          <p className="mt-1 text-4xl font-semibold tracking-[-0.02em] tabular-nums">
            {score} <span className="text-muted-foreground">/ {total}</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {score === total ? "All answers correct." : `${total - score} to review — the explanations and the lesson cover each one.`}
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="outline" onClick={restart}>
              <RotateCcw aria-hidden="true" />
              Retry quiz
            </Button>
            <MarkDoneButton slug={slug} />
            {nextHref ? (
              <Button asChild>
                <Link href={nextHref}>
                  {nextLabel ?? "Continue"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
          </div>
        </section>
      ) : (
        <section key={index} aria-labelledby="quiz-q" className="animate-fade-up">
          <h1 id="quiz-q" ref={headingRef} tabIndex={-1} className="mb-6 text-[1.1875rem] leading-[1.4] font-semibold tracking-[-0.01em] outline-none sm:text-[1.3125rem]">
            {q.prompt}
          </h1>

          <ul className="space-y-[11px]">
            {q.choices.map((choice, i) => {
              const isAnswer = i === q.answerIndex;
              const isPicked = i === selected;
              const state = !answered ? "idle" : isAnswer ? "correct" : isPicked ? "wrong" : "dim";
              return (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => choose(i)}
                    aria-disabled={answered}
                    className={cn(
                      "flex min-h-[52px] w-full items-center gap-[13px] rounded-[11px] border bg-background px-[17px] py-3.5 text-left text-[14.5px] transition-[color,background-color,border-color,outline-color,transform] duration-200 ease-out",
                      state === "idle" && "cursor-pointer hover:border-accent-border hover:bg-accent-faint active:scale-[0.99]",
                      state === "correct" && "border-correct bg-correct-soft outline outline-[0.5px] outline-correct",
                      state === "wrong" && "border-wrong bg-wrong-soft outline outline-[0.5px] outline-wrong",
                      state === "dim" && "text-muted-foreground",
                      answered && "cursor-default",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-[26px] shrink-0 items-center justify-center rounded-[7px] bg-muted text-[13px] font-semibold text-muted-foreground transition-colors duration-200",
                        state === "correct" && "bg-correct text-background",
                        state === "wrong" && "bg-wrong text-background",
                      )}
                      aria-hidden="true"
                    >
                      {LETTERS[i]}
                    </span>
                    <span className={cn("flex-1", (state === "correct" || state === "wrong") && "font-medium")}>{choice}</span>
                    {state === "correct" ? <Check className="size-[19px] shrink-0 animate-fade-in text-correct" strokeWidth={3} aria-label="Correct answer" /> : null}
                    {state === "wrong" ? <X className="size-[19px] shrink-0 animate-fade-in text-wrong" strokeWidth={3} aria-label="Your answer, incorrect" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>

          <div aria-live="polite">
            {answered ? (
              <div
                className={cn(
                  "mt-[18px] flex animate-fade-up gap-3 rounded-[11px] border px-[17px] py-[15px]",
                  selected === q.answerIndex ? "border-correct/30 bg-correct-soft" : "border-wrong/30 bg-wrong-soft",
                )}
              >
                {selected === q.answerIndex ? (
                  <CircleCheck className="mt-px size-5 shrink-0 text-correct" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  <CircleX className="mt-px size-5 shrink-0 text-wrong" strokeWidth={2.5} aria-hidden="true" />
                )}
                <div className="min-w-0 text-[13.5px] leading-[1.55]">
                  <strong className={selected === q.answerIndex ? "text-correct" : "text-wrong"}>
                    {selected === q.answerIndex ? "Correct." : `Incorrect — the answer is ${LETTERS[q.answerIndex]}.`}
                  </strong>
                  {q.explanation ? <div className="mt-0.5">{q.explanation}</div> : null}
                  {(() => {
                    const cardId = `quiz-${slug}-${q.id}`;
                    const added = hasMyCard(storageKey, cardId);
                    return (
                      <button
                        type="button"
                        disabled={added}
                        onClick={() => {
                          addMyCardFromQuiz(storageKey, {
                            id: cardId,
                            chapter: slug,
                            front: q.promptSource,
                            back: `**Answer.** ${q.answerSource}${q.explanationSource ? `\n\n${q.explanationSource}` : ""}`,
                          });
                          bump((n) => n + 1);
                        }}
                        className="mt-2 -ml-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-accent transition-colors hover:bg-accent-soft disabled:cursor-default disabled:text-muted-foreground disabled:hover:bg-transparent"
                      >
                        {added ? <Check className="size-3.5" aria-hidden="true" /> : <Layers className="size-3.5" aria-hidden="true" />}
                        {added ? "In your cards" : "Add to cards"}
                      </button>
                    );
                  })()}
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-[26px] flex justify-end">
            <Button onClick={next} disabled={!answered} className="rounded-[10px] px-[22px] font-semibold">
              {index + 1 >= total ? "See score" : "Next question"}
              <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
