// LOCKED (engine zone). Reads /content from disk at build time and validates it.
// Server-only: never import this from a "use client" file.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { z } from "zod";
import moduleConfig from "@/content/module.config";
import {
  cheatsheetFrontmatterSchema,
  exerciseFileSchema,
  lessonFrontmatterSchema,
  moduleConfigSchema,
  quizSchema,
  cardsSchema,
  type Cards,
  type ChapterRef,
  type LessonFrontmatter,
  type ModuleConfig,
  type Quiz,
} from "./schema";

export const CONTENT_DIR = path.join(process.cwd(), "content");
const CHAPTERS_DIR = path.join(CONTENT_DIR, "chapters");

export class ContentError extends Error {
  constructor(file: string, details: string) {
    super(`\n\n[content] Invalid content in ${path.relative(process.cwd(), file)}\n${details}\n`);
    this.name = "ContentError";
  }
}

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => {
      const where = issue.path.length
        ? issue.path.map((p) => (typeof p === "number" ? `[${p}]` : `.${String(p)}`)).join("").replace(/^\./, "")
        : "(root)";
      return `  - ${where}: ${issue.message}`;
    })
    .join("\n");
}

function parseWith<T extends z.ZodType>(schema: T, data: unknown, file: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) throw new ContentError(file, formatIssues(result.error));
  return result.data;
}

function readIfExists(file: string): string | null {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
}

function readMatter(file: string): { data: Record<string, unknown>; content: string } | null {
  const raw = readIfExists(file);
  if (raw === null) return null;
  try {
    // Pass a fresh options object so gray-matter's internal cache never returns stale data in dev.
    const parsed = matter(raw, {});
    return { data: parsed.data ?? {}, content: parsed.content };
  } catch (err) {
    throw new ContentError(file, `  - frontmatter is not valid YAML: ${(err as Error).message}`);
  }
}

/* ---------------- module ---------------- */

export function getModule(): ModuleConfig {
  return parseWith(moduleConfigSchema, moduleConfig, path.join(CONTENT_DIR, "module.config.ts"));
}

export function getChapterRef(slug: string): (ChapterRef & { index: number }) | null {
  const chapters = getModule().chapters;
  const index = chapters.findIndex((c) => c.slug === slug);
  return index === -1 ? null : { ...chapters[index], index };
}

const chapterFile = (slug: string, name: string) => path.join(CHAPTERS_DIR, slug, name);

/* ---------------- lesson ---------------- */

export interface Lesson {
  frontmatter: LessonFrontmatter;
  body: string;
}

export function getLesson(slug: string): Lesson | null {
  const file = chapterFile(slug, "lesson.mdx");
  const parsed = readMatter(file);
  if (!parsed) return null;
  return { frontmatter: parseWith(lessonFrontmatterSchema, parsed.data, file), body: parsed.content };
}

/* ---------------- quiz ---------------- */

export function getQuiz(slug: string): Quiz | null {
  const file = chapterFile(slug, "quiz.json");
  const raw = readIfExists(file);
  if (raw === null) return null;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (err) {
    throw new ContentError(file, `  - not valid JSON: ${(err as Error).message}`);
  }
  return parseWith(quizSchema, json, file);
}

/* ---------------- cards (global deck) ---------------- */

export function getCards(slug: string): Cards | null {
  const file = chapterFile(slug, "cards.json");
  const raw = readIfExists(file);
  if (raw === null) return null;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (err) {
    throw new ContentError(file, `  - not valid JSON: ${(err as Error).message}`);
  }
  return parseWith(cardsSchema, json, file);
}

/* ---------------- exercises (td / tp / exam) ---------------- */

export interface Exercise {
  id: string;
  title: string;
  statement?: string;
  hints: string[];
  solutionSteps: string[];
  finalAnswer?: string;
}

export interface ExerciseSet {
  title?: string;
  /** Optional MDX body below the frontmatter, shown above the exercise list. */
  intro: string;
  exercises: Exercise[];
}

function loadExerciseFile(file: string, idPrefix = ""): ExerciseSet | null {
  const parsed = readMatter(file);
  if (!parsed) return null;
  const data = parseWith(exerciseFileSchema, parsed.data, file);
  const exercises = (data.exercises ?? []).map((ex, i) => ({
    id: `${idPrefix}${ex.id ?? `ex-${i + 1}`}`,
    title: ex.title ?? `Exercise ${i + 1}`,
    statement: ex.statement,
    hints: ex.hints ?? [],
    solutionSteps: ex.solutionSteps ?? [],
    finalAnswer: ex.finalAnswer,
  }));
  if (exercises.length === 0) return null; // an empty stub counts as "absent"
  return { title: data.title, intro: parsed.content.trim(), exercises };
}

export type ExerciseKind = "td" | "tp";

export function getExercises(slug: string, kind: ExerciseKind, idPrefix = ""): ExerciseSet | null {
  return loadExerciseFile(chapterFile(slug, `${kind}.mdx`), idPrefix);
}

export function getExam(): ExerciseSet | null {
  return loadExerciseFile(path.join(CONTENT_DIR, "exam.mdx"), "exam-");
}

/* ---------------- cheatsheet ---------------- */

export interface Cheatsheet {
  title?: string;
  body: string;
}

export function getCheatsheet(slug: string): Cheatsheet | null {
  const file = chapterFile(slug, "cheatsheet.mdx");
  const parsed = readMatter(file);
  if (!parsed) return null;
  const fm = parseWith(cheatsheetFrontmatterSchema, parsed.data, file);
  return { title: fm.title, body: parsed.content.trim() };
}

/* ---------------- navigation ---------------- */

export type SectionKind = "lesson" | "quiz" | "td" | "tp" | "cheatsheet";

/** Lesson, quiz and cheatsheet always exist (they show a placeholder when empty). TD/TP only when they have exercises. */
export function getChapterSections(slug: string): SectionKind[] {
  const sections: SectionKind[] = ["lesson", "quiz"];
  if (getExercises(slug, "td")) sections.push("td");
  if (getExercises(slug, "tp")) sections.push("tp");
  sections.push("cheatsheet");
  return sections;
}

export interface NavChapter {
  slug: string;
  title: string;
  number: number;
  sections: SectionKind[];
}

export interface NavData {
  title: string;
  storageKey: string;
  chapters: NavChapter[];
}

export function getNav(): NavData {
  const mod = getModule();
  return {
    title: mod.title,
    storageKey: `study-app:${mod.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    chapters: mod.chapters.map((c, i) => ({
      slug: c.slug,
      title: c.title,
      number: i + 1,
      sections: getChapterSections(c.slug),
    })),
  };
}

/* ---------------- full validation (used by `npm run validate` / prebuild) ---------------- */

export function validateAllContent(): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const attempt = (fn: () => unknown) => {
    try {
      fn();
    } catch (err) {
      errors.push(err instanceof Error ? err.message.trim() : String(err));
    }
  };

  let mod: ModuleConfig | null = null;
  attempt(() => (mod = getModule()));
  if (!mod) return { errors, warnings };
  const chapters = (mod as ModuleConfig).chapters;

  for (const ch of chapters) {
    const dir = path.join(CHAPTERS_DIR, ch.slug);
    if (!fs.existsSync(dir)) {
      warnings.push(`chapter "${ch.slug}" is in module.config.ts but content/chapters/${ch.slug}/ does not exist`);
      continue;
    }
    attempt(() => getLesson(ch.slug) ?? warnings.push(`${ch.slug}: lesson.mdx missing`));
    attempt(() => getQuiz(ch.slug) ?? warnings.push(`${ch.slug}: quiz.json missing`));
    attempt(() => getCards(ch.slug));
    attempt(() => getExercises(ch.slug, "td"));
    attempt(() => getExercises(ch.slug, "tp"));
    attempt(() => getCheatsheet(ch.slug));
  }
  attempt(() => getExam());

  if (fs.existsSync(CHAPTERS_DIR)) {
    const known = new Set(chapters.map((c) => c.slug));
    for (const entry of fs.readdirSync(CHAPTERS_DIR, { withFileTypes: true })) {
      if (entry.isDirectory() && !known.has(entry.name)) {
        warnings.push(`content/chapters/${entry.name}/ exists but is not listed in module.config.ts (it will not be shown)`);
      }
    }
  }
  return { errors, warnings };
}
