// LOCKED (engine zone). Build-time MDX check used by `npm run validate`:
// compiles every MDX string in /content with the same remark plugins as the renderer,
// and reports JSX tags that are not a registered widget or engine component.
import path from "node:path";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { registry } from "@/components/interactive/registry";
import {
  getCards,
  getCheatsheet,
  getExam,
  getExercises,
  getLesson,
  getModule,
  getQuiz,
  type ExerciseSet,
} from "@/engine/content/loader";
import { baseComponents } from "./base-components";
import remarkFenceToCodeProp from "./remark-fence-to-code-prop";

interface Source {
  where: string;
  source: string;
}

const KNOWN = new Set([...Object.keys(registry), ...Object.keys(baseComponents)]);

function collect(): Source[] {
  const out: Source[] = [];
  const add = (where: string, source: string | undefined) => {
    if (source && source.trim()) out.push({ where, source });
  };
  const addSet = (file: string, set: ExerciseSet | null) => {
    if (!set) return;
    add(file, set.intro);
    for (const ex of set.exercises) {
      add(`${file} (${ex.id}.statement)`, ex.statement);
      ex.hints.forEach((h, i) => add(`${file} (${ex.id}.hints[${i}])`, h));
      ex.solutionSteps.forEach((s, i) => add(`${file} (${ex.id}.solutionSteps[${i}])`, s));
      add(`${file} (${ex.id}.finalAnswer)`, ex.finalAnswer);
    }
  };

  for (const ch of getModule().chapters) {
    const dir = path.join("content", "chapters", ch.slug);
    const lesson = getLesson(ch.slug);
    if (lesson) {
      const f = path.join(dir, "lesson.mdx");
      add(f, lesson.body);
      lesson.frontmatter.objectives?.forEach((s, i) => add(`${f} (objectives[${i}])`, s));
      lesson.frontmatter.prerequisites?.forEach((s, i) => add(`${f} (prerequisites[${i}])`, s));
      add(`${f} (tldr)`, lesson.frontmatter.tldr);
    }
    const quiz = getQuiz(ch.slug);
    quiz?.questions.forEach((q, i) => {
      const f = `${path.join(dir, "quiz.json")} (questions[${i}]`;
      add(`${f}.prompt)`, q.prompt);
      q.choices.forEach((c, j) => add(`${f}.choices[${j}])`, c));
      add(`${f}.explanation)`, q.explanation);
    });
    getCards(ch.slug)?.cards.forEach((c, i) => {
      const f = `${path.join(dir, "cards.json")} (cards[${i}]`;
      add(`${f}.front)`, c.front);
      add(`${f}.back)`, c.back);
    });
    addSet(path.join(dir, "td.mdx"), getExercises(ch.slug, "td"));
    addSet(path.join(dir, "tp.mdx"), getExercises(ch.slug, "tp"));
    add(path.join(dir, "cheatsheet.mdx"), getCheatsheet(ch.slug)?.body);
  }
  addSet(path.join("content", "exam.mdx"), getExam());
  return out;
}

interface Node {
  type: string;
  name?: string | null;
  children?: Node[];
}

/** Remark plugin that records capitalised JSX tags not present in the component map. */
function remarkUnknownTags(found: Set<string>) {
  return () => (tree: Node) => {
    const walk = (n: Node) => {
      if ((n.type === "mdxJsxFlowElement" || n.type === "mdxJsxTextElement") && n.name && /^[A-Z]/.test(n.name)) {
        if (!KNOWN.has(n.name)) found.add(n.name);
      }
      n.children?.forEach(walk);
    };
    walk(tree);
  };
}

export async function checkAllMdx(): Promise<string[]> {
  const errors: string[] = [];
  for (const { where, source } of collect()) {
    const unknown = new Set<string>();
    try {
      await compile(source, {
        remarkPlugins: [remarkGfm, remarkMath, remarkFenceToCodeProp, remarkUnknownTags(unknown)],
      });
    } catch (err) {
      errors.push(`[content] MDX error in ${where}\n  - ${(err as Error).message}`);
      continue;
    }
    if (unknown.size) {
      errors.push(
        `[content] Unknown component in ${where}\n  - <${[...unknown].join(">, <")}> is not registered. ` +
          `Known: ${[...KNOWN].sort().join(", ")}. Add new widgets to components/interactive/registry.ts.`,
      );
    }
  }
  return errors;
}
