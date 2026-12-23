// LOCKED (engine zone). Quiz screen: renders MDX for prompts/choices on the server, runs on the client.
import path from "node:path";
import { getChapterRef, getChapterSections, getQuiz } from "@/engine/content/loader";
import { Mdx } from "@/engine/mdx/render";
import { QuizRunner, type RenderedQuestion } from "@/engine/components/quiz-runner";
import { ChapterPager } from "@/engine/components/chapter-pager";
import { EmptyState, PageHeader, chapterEyebrow } from "@/engine/components/page-header";

export function QuizScreen({ slug }: { slug: string }) {
  const ref = getChapterRef(slug)!;
  const quiz = getQuiz(slug);
  const file = path.join("content", "chapters", slug, "quiz.json");
  const sections = getChapterSections(slug);
  const next = sections.includes("td") ? "td" : sections.includes("tp") ? "tp" : "cheatsheet";
  const nextLabel = next === "cheatsheet" ? "Cheatsheet" : next.toUpperCase();
  const eyebrow = chapterEyebrow(ref.index + 1, "Quiz");

  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="mx-auto max-w-[640px] px-5 py-6 sm:px-8 lg:py-[34px]">
        <PageHeader eyebrow={eyebrow} title={`${ref.title} — Quiz`} />
        <EmptyState>
          No questions yet. Add them to <code>{file}</code>.
        </EmptyState>
        <ChapterPager slug={slug} section="quiz" />
      </div>
    );
  }

  const questions: RenderedQuestion[] = quiz.questions.map((q, i) => {
    const where = `${file} (questions[${i}]`;
    return {
      id: q.id ?? `q${i + 1}`,
      prompt: <Mdx source={q.prompt} file={`${where}.prompt)`} tight />,
      choices: q.choices.map((c, j) => <Mdx key={j} source={c} file={`${where}.choices[${j}])`} tight zoom={false} />),
      answerIndex: q.answerIndex,
      promptSource: q.prompt,
      answerSource: q.choices[q.answerIndex],
      explanationSource: q.explanation,
      explanation: q.explanation ? <Mdx source={q.explanation} file={`${where}.explanation)`} tight /> : null,
    };
  });

  return (
    <div className="px-5 py-6 sm:px-8 lg:py-[34px]">
      <QuizRunner
        slug={slug}
        questions={questions}
        eyebrow={eyebrow}
        nextHref={`/chapters/${slug}/${next}/`}
        nextLabel={nextLabel}
      />
      <div className="mx-auto max-w-[640px]">
        <ChapterPager slug={slug} section="quiz" />
      </div>
    </div>
  );
}
