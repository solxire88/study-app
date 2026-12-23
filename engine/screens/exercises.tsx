// LOCKED (engine zone). TD / TP / Exam screens — all share the same exercise layout.
import path from "node:path";
import Link from "next/link";
import {
  getChapterRef,
  getChapterSections,
  getExam,
  getExercises,
  getModule,
  type ExerciseKind,
  type ExerciseSet,
} from "@/engine/content/loader";
import { Mdx } from "@/engine/mdx/render";
import { ExerciseBrowser, type ExerciseGroup, type RenderedExercise } from "@/engine/components/exercise-browser";
import { ChapterPager } from "@/engine/components/chapter-pager";
import { EmptyState, PageHeader, chapterEyebrow } from "@/engine/components/page-header";
import { cn } from "@/engine/lib/utils";

/** `scope` names the file an exercise comes from ("td:<slug>", "exam"). Marks are stored under it, so a TD exercise shares its marks with the exam page. */
function renderSet(set: ExerciseSet, file: string, scope: string, idPrefix = ""): RenderedExercise[] {
  return set.exercises.map((ex) => ({
    id: ex.id,
    markId: `${scope}:m:${ex.id.slice(idPrefix.length)}`,
    title: ex.title,
    statement: ex.statement ? <Mdx source={ex.statement} file={`${file} (${ex.id}.statement)`} tight /> : null,
    hints: ex.hints.map((h, i) => <Mdx key={i} source={h} file={`${file} (${ex.id}.hints[${i}])`} tight />),
    steps: ex.solutionSteps.map((s, i) => <Mdx key={i} source={s} file={`${file} (${ex.id}.solutionSteps[${i}])`} tight />),
    finalAnswer: ex.finalAnswer ? <Mdx source={ex.finalAnswer} file={`${file} (${ex.id}.finalAnswer)`} tight /> : null,
    finalAnswerSource: ex.finalAnswer,
  }));
}

const rel = (...p: string[]) => path.join("content", ...p);

export function ExerciseScreen({ slug, kind }: { slug: string; kind: ExerciseKind }) {
  const ref = getChapterRef(slug)!;
  const set = getExercises(slug, kind)!;
  const sections = getChapterSections(slug);
  const file = rel("chapters", slug, `${kind}.mdx`);
  const both = sections.includes("td") && sections.includes("tp");

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-6 sm:px-8 lg:px-11 lg:py-[34px]">
      <PageHeader
        eyebrow={chapterEyebrow(ref.index + 1, kind.toUpperCase())}
        title={`${ref.title} — ${kind.toUpperCase()}`}
        actions={
          both ? (
            <nav aria-label="Exercise type" className="inline-flex rounded-[9px] bg-muted p-[3px]">
              {(["td", "tp"] as const).map((k) => (
                <Link
                  key={k}
                  href={`/chapters/${slug}/${k}/`}
                  aria-current={k === kind ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 min-w-14 items-center justify-center rounded-[7px] px-4 text-[13px]",
                    k === kind ? "bg-background font-semibold shadow-[0_1px_2px_rgba(0,0,0,.06)]" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {k.toUpperCase()}
                </Link>
              ))}
            </nav>
          ) : null
        }
      />
      {set.intro ? <Mdx source={set.intro} file={file} className="mb-6 max-w-3xl" /> : null}
      <ExerciseBrowser groups={[{ exercises: renderSet(set, file, `${kind}:${slug}`) }]} kind={kind} />
      <ChapterPager slug={slug} section={kind} />
    </div>
  );
}

/** Exam exercises (content/exam.mdx) followed by TD/TP exercises of chapters marked examEligible. */
export function getExamSources() {
  const out: { label: string; set: ExerciseSet; file: string; scope: string; idPrefix?: string }[] = [];
  const exam = getExam();
  if (exam) out.push({ label: "Exam exercises", set: exam, file: rel("exam.mdx"), scope: "exam" });
  getModule().chapters.forEach((ch, i) => {
    if (!ch.examEligible) return;
    for (const kind of ["td", "tp"] as const) {
      const idPrefix = `${ch.slug}-${kind}-`;
      const set = getExercises(ch.slug, kind, idPrefix);
      if (!set) continue;
      const label = `Ch. ${String(i + 1).padStart(2, "0")} ${ch.title} · ${kind.toUpperCase()}`;
      out.push({ label, set, file: rel("chapters", ch.slug, `${kind}.mdx`), scope: `${kind}:${ch.slug}`, idPrefix });
    }
  });
  return out;
}

export function ExamScreen() {
  const sources = getExamSources();
  const groups: ExerciseGroup[] = sources.map((s) => ({
    label: sources.length > 1 ? s.label : undefined,
    exercises: renderSet(s.set, s.file, s.scope, s.idPrefix),
  }));
  const intro = getExam()?.intro;

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-6 sm:px-8 lg:px-11 lg:py-[34px]">
      <PageHeader eyebrow="Module · Exam" title="Exam" meta="Exam-style exercises with step-by-step solutions." />
      {intro ? <Mdx source={intro} file={rel("exam.mdx")} className="mb-6 max-w-3xl" /> : null}
      {groups.length ? (
        <ExerciseBrowser groups={groups} kind="exam" />
      ) : (
        <EmptyState>
          No exam exercises yet. Add them to <code>content/exam.mdx</code> or set <code>examEligible: true</code> on a chapter.
        </EmptyState>
      )}
    </div>
  );
}

