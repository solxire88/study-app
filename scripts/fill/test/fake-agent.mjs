// Stand-in for a coding agent in the fill TUI test. Behaviour depends on the task text in argv[2].
import fs from "node:fs";
const p = process.argv[2] ?? "";
console.log("fake agent:", p.split("Task:")[1]?.slice(0, 60).replace(/\n/g, " ") ?? "?");
const w = (f, s) => fs.writeFileSync(f, s);
if (p.includes("sort the course files") && fs.existsSync(".fake-auth")) {
  console.error("Error: not logged in. Please log in first.");
  process.exit(1);
}
if (p.includes("sort the course files")) {
  fs.mkdirSync("sources/chapter1/lecture", { recursive: true });
  for (const f of fs.readdirSync("sources/inbox")) if (!f.startsWith(".")) fs.renameSync(`sources/inbox/${f}`, `sources/chapter1/lecture/${f}`);
  w("sources/PLAN.md", `# Module plan\n\nStatus: draft\n\nTitle: Test\nLanguage: en\n\n## Chapters\n\n| # | Slug | Title | Lecture | TD | Solution | TP | Summary | examEligible |\n|---|------|-------|---------|----|----------|----|---------|--------------|\n| 1 | chapter1 | First chapter | yes | no | no | no | no | no |\n\n## Gaps and risks\n\n- the title was guessed from the file name\n`);
} else if (p.includes("write the lesson of chapter")) w("content/chapters/chapter1/lesson.mdx", "---\nobjectives: []\n---\n\n## Intro\n\nHello world words here.\n");
else if (p.includes("write the quiz of")) w("content/chapters/chapter1/quiz.json", JSON.stringify({ questions: [{ prompt: "q?", choices: ["a", "b"], answerIndex: 0 }] }));
else if (p.includes("write the cards of")) {
  console.log("cards task fails on purpose");
  process.exit(1);
} else if (p.includes("write the cheatsheet of")) w("content/chapters/chapter1/cheatsheet.mdx", '<Note title="x">y</Note>\n');
else if (p.includes("review the filled module")) w("sources/REVIEW.md", fs.readFileSync("content/chapters/chapter1/cards.json", "utf8").includes("c-1") ? "# Review\n\nNo problems found.\n" : "# Review\n\n## chapter1\n\n- cards: missing\n- quiz answer key is wrong for question 1\n");
else if (p.includes("fix these problems")) {
  w("content/chapters/chapter1/cards.json", JSON.stringify({ cards: [{ id: "c-1", front: "f", back: "b" }] }));
}
