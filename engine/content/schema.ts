// LOCKED (engine zone). Zod schemas for every content file.
// Rule of thumb: only quiz grading data is strict. Everything else is optional
// so a half-filled module still builds and renders.
import { z } from "zod";

/* ---------- module.config.ts ---------- */
export const chapterRefSchema = z.object({
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "slug must be kebab-case (a-z, 0-9, hyphens)"),
  title: z.string().min(1),
  examEligible: z.boolean().optional(),
});

export const moduleConfigSchema = z
  .object({
    title: z.string().min(1),
    /** Optional accent colour (#RRGGBB). Every accent shade, light and dark, is derived from it. */
    accent: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/, "accent must be a 6-digit hex colour like #3D5AF1")
      .optional(),
    /** Language of the course content, as a BCP 47 tag ("en", "fr", "pt-BR"). Sets <html lang>: screen-reader voice,
     *  hyphenation and quote style. Defaults to "en". UI labels stay English either way. */
    lang: z
      .string()
      .regex(/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/, 'lang must be a language tag like "en", "fr" or "pt-BR"')
      .optional(),
    chapters: z.array(chapterRefSchema),
  })
  .superRefine((cfg, ctx) => {
    const seen = new Set<string>();
    cfg.chapters.forEach((c, i) => {
      if (seen.has(c.slug)) {
        ctx.addIssue({ code: "custom", path: ["chapters", i, "slug"], message: `duplicate slug "${c.slug}"` });
      }
      seen.add(c.slug);
    });
  });

export type ModuleConfig = z.infer<typeof moduleConfigSchema>;
export type ChapterRef = z.infer<typeof chapterRefSchema>;

/* ---------- lesson.mdx frontmatter ---------- */
export const lessonFrontmatterSchema = z.object({
  title: z.string().optional(),
  objectives: z.array(z.string()).optional(),
  prerequisites: z.array(z.string()).optional(),
  tldr: z.string().optional(),
  readingMinutes: z.number().positive().optional(),
});
export type LessonFrontmatter = z.infer<typeof lessonFrontmatterSchema>;

/* ---------- quiz.json (STRICT: this is graded) ---------- */
export const quizQuestionSchema = z
  .object({
    id: z.string().min(1).optional(),
    prompt: z.string().min(1, "prompt is required"),
    choices: z.array(z.string().min(1)).min(2, "need at least 2 choices"),
    answerIndex: z.number().int("answerIndex must be an integer").nonnegative(),
    explanation: z.string().optional(),
  })
  .superRefine((q, ctx) => {
    if (q.answerIndex >= q.choices.length) {
      ctx.addIssue({
        code: "custom",
        path: ["answerIndex"],
        message: `answerIndex ${q.answerIndex} is out of range (question has ${q.choices.length} choices, valid: 0-${q.choices.length - 1})`,
      });
    }
  });

export const quizSchema = z
  .object({ questions: z.array(quizQuestionSchema) })
  .strict()
  .superRefine((quiz, ctx) => {
    const seen = new Set<string>();
    quiz.questions.forEach((q, i) => {
      if (!q.id) return;
      if (seen.has(q.id)) ctx.addIssue({ code: "custom", path: ["questions", i, "id"], message: `duplicate id "${q.id}"` });
      seen.add(q.id);
    });
  });
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type Quiz = z.infer<typeof quizSchema>;

/* ---------- td.mdx / tp.mdx / exam.mdx frontmatter ---------- */
// statement, hints, solutionSteps and finalAnswer are MDX strings (math allowed).
export const exerciseSchema = z.object({
  id: z.string().optional(),
  title: z.string().optional(),
  statement: z.string().optional(),
  hints: z.array(z.string()).optional(),
  solutionSteps: z.array(z.string()).optional(),
  finalAnswer: z.string().optional(),
});
export const exerciseFileSchema = z.object({
  title: z.string().optional(),
  exercises: z.array(exerciseSchema).nullish(),
});
export type ExerciseInput = z.infer<typeof exerciseSchema>;

/* ---------- cheatsheet.mdx frontmatter ---------- */
export const cheatsheetFrontmatterSchema = z.object({ title: z.string().optional() });

/* ---------- cards.json (STRICT: the global deck is built from it) ---------- */
export const cardSchema = z
  .object({
    id: z.string().min(1, "id is required (stable, kebab-case): saved progress is keyed by it"),
    front: z.string().min(1, "front is required"),
    back: z.string().min(1, "back is required"),
    tags: z.array(z.string().min(1)).optional(),
  })
  .strict();

export const cardsSchema = z
  .object({ cards: z.array(cardSchema) })
  .strict()
  .superRefine((deck, ctx) => {
    const seen = new Set<string>();
    deck.cards.forEach((c, i) => {
      if (seen.has(c.id)) ctx.addIssue({ code: "custom", path: ["cards", i, "id"], message: `duplicate id "${c.id}"` });
      seen.add(c.id);
    });
  });
export type Card = z.infer<typeof cardSchema>;
export type Cards = z.infer<typeof cardsSchema>;
