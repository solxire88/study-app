# Content format

<p align="center">
  <img src="chapter-files.png" alt="Each chapter is a few plain files: lesson.mdx, quiz.json, cards.json, td.mdx, tp.mdx and cheatsheet.mdx become the lesson, quiz, flashcards, exercises, lab and cheatsheet pages. module.config.ts sets the sidebar order and exam.mdx the exam page.">
</p>

### Content format at a glance

```text
content/
  module.config.ts          title, optional accent and lang, chapter order
  exam.mdx                  optional: exam exercises
  chapters/<slug>/
    lesson.mdx              frontmatter + MDX body
    quiz.json               questions (strictly validated)
    cards.json              flashcards for the module-wide deck (strictly validated)
    td.mdx                  optional exercises
    tp.mdx                  optional exercises
    cheatsheet.mdx          formula cards and notes
public/content/<slug>/      images for that chapter
```

A lesson:

```mdx
---
objectives:
  - State the Pythagorean theorem.
tldr: In a right triangle, $a^2 + b^2 = c^2$.
readingMinutes: 6
---

## The theorem

Markdown, tables, $inline$ and $$display$$ math, and widgets.

<MathBlock tex="a^2 + b^2 = c^2" label="Pythagorean theorem" />
```

A quiz question (in JSON, double every backslash):

```json
{
  "questions": [
    {
      "prompt": "Which side is the hypotenuse?",
      "choices": ["The longest side", "The shortest side"],
      "answerIndex": 0,
      "explanation": "It is opposite the right angle, so it is the longest side."
    }
  ]
}
```

An exercise in `td.mdx`, `tp.mdx` or `exam.mdx`:

```mdx
---
exercises:
  - title: Missing side
    statement: |
      A right triangle has legs $a = 3$ and $b = 4$. Find the hypotenuse $c$.
    hints:
      - Start with $c^2 = a^2 + b^2$.
    solutionSteps:
      - |
        **Sum of squares.** $c^2 = 9 + 16 = 25$.
      - |
        **Square root.** $c = \sqrt{25} = 5$.
    finalAnswer: $c = 5$
---
```

A cheatsheet:

```mdx
<Formulas title="Key formulas">
  <Formula label="Pythagorean theorem" tex="a^2 + b^2 = c^2" />
</Formulas>

<Cards>
  <Card title="Definitions">
    - **Hypotenuse**: the side opposite the right angle.
  </Card>
</Cards>
```

A TD or TP tab appears only when it has at least one exercise. The full rules (every field, YAML
quoting, visibility, images) are in [CLAUDE.md](../CLAUDE.md).
