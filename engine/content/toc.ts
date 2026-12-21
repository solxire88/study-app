// LOCKED (engine zone). Builds the "On this page" list from ## / ### headings in MDX source.
// Uses github-slugger, the same algorithm rehype-slug uses, so ids match the rendered headings.
import GithubSlugger from "github-slugger";

export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
}

export function extractToc(mdx: string): TocItem[] {
  const slugger = new GithubSlugger();
  const items: TocItem[] = [];
  let inFence = false;
  for (const line of mdx.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
    if (inFence) continue;
    const m = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!m) continue;
    const depth = m[1].length;
    // Plain text as rehype-slug sees it: drop markdown emphasis/code/link syntax and math delimiters.
    const text = m[2]
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/\$([^$]*)\$/g, "$1")
      .trim();
    const id = slugger.slug(text);
    if (depth === 2 || depth === 3) items.push({ id, text, depth });
  }
  return items;
}
