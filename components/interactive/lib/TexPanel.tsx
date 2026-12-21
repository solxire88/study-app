"use client";
// Shared helper (not registered): the grey box of live equations under a widget, readable at any width.
// Wide containers show each row on one line (items of a row side by side). Narrow containers (a solution
// panel on a phone) stack every item and break each chain "a = b = c" at its "=" signs, aligned.
import { LiveTex } from "./LiveTex";
import { cx } from "./math";

export interface TexPanelProps {
  /** One entry per row. A row is one equation, or several shown side by side when there is room. */
  rows: (string | string[])[];
  className?: string;
}

/** Split at "=" signs outside braces, so "\frac{a}{b} = c = d" gives three parts. */
function splitEquals(tex: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (let i = 0; i < tex.length; i++) {
    const ch = tex[i];
    if (ch === "\\" && i + 1 < tex.length) {
      cur += ch + tex[i + 1];
      i++;
      continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (ch === "=" && depth === 0) {
      parts.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  parts.push(cur.trim());
  return parts;
}

function wideTex(rows: (string | string[])[]): string {
  const lines = rows.map((r) => (Array.isArray(r) ? r.join(",\\qquad ") : r));
  return lines.length === 1 ? lines[0] : `\\begin{gathered}${lines.join("\\\\[3pt]")}\\end{gathered}`;
}

function narrowTex(rows: (string | string[])[]): string {
  const blocks = rows.flat().map((eq) => {
    const [head, ...rest] = splitEquals(eq);
    if (!rest.length) return `${head} &`;
    return [`${head} &= ${rest[0]}`, ...rest.slice(1).map((p) => `&= ${p}`)].join("\\\\");
  });
  return `\\begin{aligned}${blocks.join("\\\\[7pt]")}\\end{aligned}`;
}

export function TexPanel({ rows, className }: TexPanelProps) {
  return (
    <div className={cx("rounded-lg bg-subtle px-3 py-1", className)}>
      <div className="hidden overflow-x-auto text-[14px] @lg:block">
        <LiveTex tex={wideTex(rows)} display />
      </div>
      <div className="overflow-x-auto text-[13px] @lg:hidden">
        <LiveTex tex={narrowTex(rows)} display />
      </div>
    </div>
  );
}
