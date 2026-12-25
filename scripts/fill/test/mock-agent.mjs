// Slow, realistic stand-in for a coding agent, used by mock-setup.mjs. Runs in the mock clone's root.
// Chapter "conditional" cards fail the first time, so you can try Retry. The first review lists problems.
import fs from "node:fs";
const prompt = process.argv[2] ?? "";
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const w = (f, s) => fs.writeFileSync(f, s);
const say = (s) => console.log(s);

const CHAPTERS = {
  counting: { title: "Counting", formula: "\\binom{n}{k} = \\frac{n!}{k!\\,(n-k)!}", term: "Permutation", def: "an ordered arrangement" },
  conditional: { title: "Conditional probability", formula: "P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)}", term: "Independence", def: "P(A and B) = P(A)P(B)" },
  "random-variables": { title: "Random variables", formula: "E[X] = \\sum_x x\\,P(X = x)", term: "Variance", def: "the mean squared distance to the mean" },
};

if (prompt.includes("sort the course files")) {
  say("Reading 6 files in sources/inbox/ ...");
  await sleep(3);
  const place = { counting: "ch1", conditional: "ch2", "random-variables": "ch3" };
  for (const [slug, prefix] of Object.entries(place))
    for (const f of fs.readdirSync("sources/inbox")) {
      if (!f.startsWith(prefix + "-")) continue;
      const kind = f.includes("-td") ? "td" : "lecture";
      fs.mkdirSync(`sources/${slug}/${kind}`, { recursive: true });
      fs.renameSync(`sources/inbox/${f}`, `sources/${slug}/${kind}/${f}`);
      say(`moved ${f} -> sources/${slug}/${kind}/`);
    }
  w("sources/MANIFEST.md", "# Manifest\n\nFiles moved by the mock intake.\n");
  w(
    "sources/PLAN.md",
    `# Module plan

Status: draft

Title: Probability, mock course
Language: en
Pieces: lesson, quiz, cards, td, cheatsheet

## Chapters

| # | Slug | Title | Lecture | TD | Solution | TP | Summary | examEligible |
|---|------|-------|---------|----|----------|----|---------|--------------|
| 1 | counting | Counting | yes | yes | no | no | no | yes |
| 2 | conditional | Conditional probability | yes | yes | no | no | no | yes |
| 3 | random-variables | Random variables | yes | no | no | no | no | no |

## Gaps and risks

- Chapter 1 TD has no solution file: the TD writer will solve it itself and say so.
- Chapter 3 title was guessed from the file name.
- notes-misc.txt could not be placed and stays in the inbox.
`,
  );
  say("Plan written, status draft.");
  process.exit(0);
}

const piece = /write the (\w+) of chapter "([^"]+)"/.exec(prompt);
if (piece) {
  const [, kind, slug] = piece;
  const ch = CHAPTERS[slug];
  const dir = `content/chapters/${slug}`;
  say(`Reading sources/${slug}/ ...`);
  await sleep(2 + Math.random() * 2);
  if (kind === "lesson")
    w(`${dir}/lesson.mdx`, `---\nobjectives:\n  - Use the main idea of ${ch.title.toLowerCase()}.\ntldr: ${ch.title} in one page.\n---\n\n## The main idea\n\nThis is the mock lesson for ${ch.title}. The key formula is below.\n\n<MathBlock tex="${ch.formula}" label="Key formula" />\n\n## A worked example\n\nPlug numbers into the formula and check the result makes sense.\n`);
  else if (kind === "quiz")
    w(`${dir}/quiz.json`, JSON.stringify({ questions: [1, 2, 3].map((n) => ({ id: `q${n}`, prompt: `Mock question ${n} about ${ch.title.toLowerCase()}?`, choices: ["The first answer", "The second answer"], answerIndex: n % 2, explanation: "Mock explanation." })) }, null, 2));
  else if (kind === "cards") {
    if (slug === "conditional" && !fs.existsSync(".mock-cards-failed")) {
      w(".mock-cards-failed", "1");
      say("Could not read page 14 of the lecture (blurred scan). Giving up on the cards.");
      process.exit(1);
    }
    w(`${dir}/cards.json`, JSON.stringify({ cards: [{ id: `${slug}-term`, front: `${ch.term}?`, back: ch.def, tags: [slug] }, { id: `${slug}-formula`, front: `Formula for ${ch.title.toLowerCase()}?`, back: `$${ch.formula}$`, tags: [slug] }] }, null, 2));
  } else if (kind === "td")
    w(`${dir}/td.mdx`, `---\nexercises:\n  - id: ${slug}-ex-1\n    title: First exercise\n    statement: |\n      Apply $${ch.formula}$ to a small case.\n    solutionSteps:\n      - |\n        **Set up.** Name the quantities.\n      - |\n        **Compute.** Plug in the numbers.\n    finalAnswer: $42$\n---\n`);
  else if (kind === "cheatsheet")
    w(`${dir}/cheatsheet.mdx`, `<Formulas title="Key formulas">\n  <Formula label="${ch.title}" tex="${ch.formula}" />\n</Formulas>\n\n<Cards>\n  <Card title="Definitions">\n    - **${ch.term}**: ${ch.def}.\n  </Card>\n</Cards>\n`);
  say(`Wrote the ${kind} of ${slug}. validate ok.`);
  process.exit(0);
}

if (prompt.includes("review the filled module")) {
  say("Re-solving answer keys ...");
  await sleep(4);
  w("sources/REVIEW.md", fs.existsSync(".mock-fixed") ? "# Review\n\nNo problems found.\n" : "# Review\n\n## counting\n\n- Quiz question 2: the answer key looks wrong, the second choice is not correct.\n- TD exercise 1: the final answer is not shown with units.\n\n## random-variables\n\n- Lesson is missing a worked example for the variance.\n");
  process.exit(0);
}
if (prompt.includes("fix these problems")) {
  say("Fixing the listed problems ...");
  await sleep(4);
  w(".mock-fixed", "1");
  process.exit(0);
}
