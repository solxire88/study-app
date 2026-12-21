// LOCKED (engine zone). Engine-owned MDX components: layout primitives for content authors.
// Widgets that add *behaviour* live in /components/interactive instead.
import katex from "katex";
import { CodeBlock } from "@/engine/components/code-block";

function tex(src: string, displayMode: boolean) {
  return katex.renderToString(src, { displayMode, throwOnError: false, strict: "ignore", output: "htmlAndMathml" });
}

const caps = "text-[11px] font-semibold tracking-[0.09em] text-muted-foreground uppercase";

/** Grid of formula cards (cheatsheets). Optional caps title above, e.g. "Key formulas". */
export function Formulas({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <section className="my-6">
      {title ? <h2 className={`${caps} !m-0 !mb-3 !p-0 !text-[11px]`}>{title}</h2> : null}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-3">{children}</div>
    </section>
  );
}

/** One formula card: label + KaTeX display + optional short note (children). */
export function Formula({ label, tex: src, children }: { label?: string; tex: string; children?: React.ReactNode }) {
  return (
    <figure className="m-0 break-inside-avoid rounded-xl border bg-background px-[18px] py-4">
      {label ? <figcaption className="mb-1 text-xs font-semibold text-muted-foreground">{label}</figcaption> : null}
      <div className="overflow-x-auto py-1 text-center text-[1.15rem] print:overflow-visible print:text-[1.05rem] [&_.katex-display]:my-1" dangerouslySetInnerHTML={{ __html: tex(src, true) }} />
      {children ? <div className="doc-tight mt-1 text-[13px] text-muted-foreground [&_p]:text-muted-foreground">{children}</div> : null}
    </figure>
  );
}

/** Side-by-side cards (two columns on wide screens). */
export function Cards({ children }: { children?: React.ReactNode }) {
  return <div className="my-6 grid gap-[18px] md:grid-cols-2">{children}</div>;
}

/**
 * A titled card. A Markdown list inside renders as divided rows, e.g.
 *   - **PPA** — prices equalise across countries.
 */
export function Card({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <section className="min-w-0 break-inside-avoid">
      {title ? <h2 className={`${caps} !m-0 !mb-2.5 !p-0 !text-[11px]`}>{title}</h2> : null}
      <div
        className="doc-tight rounded-xl border bg-background px-[18px] py-1.5 text-[13.5px] [&_li]:m-0 [&_li]:border-b [&_li]:py-[9px] [&_li]:text-muted-foreground [&_li:last-child]:border-b-0 [&_li_strong]:mr-1 [&_li_strong]:text-foreground [&_ul]:m-0 [&_ul]:list-none [&_ul]:p-0"
      >
        {children}
      </div>
    </section>
  );
}

/** Accent call-out box for short remarks. */
export function Note({ title, children }: { title?: string; children?: React.ReactNode }) {
  return (
    <aside className="my-5 break-inside-avoid rounded-[11px] border border-accent-border bg-accent-soft px-4 py-3.5 text-[13.5px]">
      {title ? <p className="!mt-0 !mb-1 font-semibold !text-foreground">{title}</p> : null}
      <div className="doc-tight">{children}</div>
    </aside>
  );
}

export const baseComponents = {
  Formulas,
  Formula,
  Cards,
  Card,
  Note,
  pre: CodeBlock,
  table: (props: React.ComponentProps<"table">) => (
    <div className="table-wrap">
      <table {...props} />
    </div>
  ),
};
