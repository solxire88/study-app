// LOCKED (engine zone). Engine-owned MDX components: layout primitives for content authors.
// Widgets that add *behaviour* live in /components/interactive instead.
import GithubSlugger from "github-slugger";
import katex from "katex";
import { Children, isValidElement } from "react";
import { CodeBlock } from "@/engine/components/code-block";
import { ZoomImage } from "@/engine/components/zoom-image";

function tex(src: string, displayMode: boolean) {
  return katex.renderToString(src, { displayMode, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

/** Section title shared by Formulas and Card: plain sentence case, readable at a glance. */
const heading = "!m-0 !mb-2.5 !p-0 !text-[14.5px] !font-semibold !tracking-[-0.005em] !text-foreground";

/** Anchor id for a titled block, same algorithm as the cheatsheet "On this page" list (see content/toc.ts). */
function anchor(title?: string): string | undefined {
  return title ? new GithubSlugger().slug(title) : undefined;
}

/** Grid of formula cards (cheatsheets). Optional title above, e.g. "Key formulas". Columns follow the width of the page area, not the screen. */
export function Formulas({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <section id={anchor(title)} className="@container my-6 scroll-mt-6">
      {title ? <h2 className={heading}>{title}</h2> : null}
      <div className="grid grid-cols-1 gap-3.5 @md:grid-cols-2 @3xl:grid-cols-3 print:grid-cols-3">{children}</div>
    </section>
  );
}

/** One formula card: label + KaTeX display + optional short note (children). */
export function Formula({ label, tex: src, children }: { label?: string; tex: string; children?: React.ReactNode }) {
  return (
    <figure className="m-0 min-w-0 break-inside-avoid rounded-xl border bg-background px-[18px] py-4">
      {label ? <figcaption className="mb-1.5 text-[13.5px] leading-snug font-medium text-foreground">{label}</figcaption> : null}
      <div className="relative overflow-x-auto py-1 text-center text-[1.15rem] print:overflow-visible print:text-[1.05rem] [&_.katex-display]:my-1" dangerouslySetInnerHTML={{ __html: tex(src, true) }} />
      {children ? <div className="doc-tight mt-1 text-[13px] text-muted-foreground [&_p]:text-muted-foreground">{children}</div> : null}
    </figure>
  );
}

/**
 * Cards that flow into columns, so a short card never leaves a hole next to a tall one.
 * One column when narrow, two from about 670px of page width. Give a card `wide` to span all columns.
 */
export function Cards({ children }: { children?: React.ReactNode }) {
  return (
    <div className="@container my-6">
      <div className="gap-x-[18px] @2xl:columns-2 print:columns-2">{children}</div>
    </div>
  );
}

/**
 * A titled card. A Markdown list inside renders as divided rows, e.g.
 *   - **PPA**: prices equalise across countries.
 * Use `wide` for wide tables or long content: the card then spans every column.
 */
export function Card({ title, wide, children }: { title?: string; wide?: boolean; children?: React.ReactNode }) {
  // A card holding a table spans every column by itself: tables do not fit in half a row.
  wide = wide ?? hasTable(children);
  return (
    <section
      id={anchor(title)}
      className={`card mb-[18px] min-w-0 scroll-mt-6 break-inside-avoid ${wide ? "[column-span:all]" : ""}`}
    >
      {title ? <h2 className={heading}>{title}</h2> : null}
      <div
        className="doc-tight rounded-xl border bg-background px-[18px] py-1.5 text-[13.5px] [&_li]:m-0 [&_li]:border-b [&_li]:py-[9px] [&_li]:text-muted-foreground [&_li:last-child]:border-b-0 [&_li_strong]:text-foreground [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0"
      >
        {children}
      </div>
    </section>
  );
}

/**
 * Call-out box for short remarks.
 * tone="warning" is the quiet, high-contrast variant for traps and common mistakes.
 */
export function Note({ title, tone = "default", children }: { title?: string; tone?: "default" | "warning"; children?: React.ReactNode }) {
  const style =
    tone === "warning"
      ? "border-l-[3px] border-foreground bg-subtle"
      : "border-accent-border bg-accent-soft";
  return (
    <aside id={anchor(title)} className={`my-5 scroll-mt-6 break-inside-avoid rounded-[11px] border px-4 py-3.5 text-[13.5px] ${style}`}>
      {title ? <p className="!mt-0 !mb-1 font-semibold !text-foreground">{title}</p> : null}
      <div className="doc-tight">{children}</div>
    </aside>
  );
}

/** True when a rendered MDX tree contains a Markdown table. */
function hasTable(node: React.ReactNode): boolean {
  return Children.toArray(node).some((child) => {
    if (!isValidElement<{ children?: React.ReactNode }>(child)) return false;
    return child.type === Table || hasTable(child.props.children);
  });
}

function Table(props: React.ComponentProps<"table">) {
  return (
    <div className="table-wrap">
      <table {...props} />
    </div>
  );
}

export const baseComponents = {
  Formulas,
  Formula,
  Cards,
  Card,
  Note,
  pre: CodeBlock,
  img: ZoomImage,
  table: Table,
};
