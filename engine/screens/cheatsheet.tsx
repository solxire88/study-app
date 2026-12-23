// LOCKED (engine zone). Per-chapter cheatsheet and the combined "All formulas" page.
import path from "node:path";
import Link from "next/link";
import { extractCheatsheetToc } from "@/engine/content/toc";
import { TableOfContents } from "@/engine/components/toc";
import { getCheatsheet, getModule } from "@/engine/content/loader";
import { Mdx } from "@/engine/mdx/render";
import { ChapterPager } from "@/engine/components/chapter-pager";
import { PrintButton } from "@/engine/components/actions";
import { EmptyState, PageHeader, chapterEyebrow } from "@/engine/components/page-header";

const wrap = "mx-auto max-w-[1000px] px-5 py-6 sm:px-8 lg:px-11 lg:py-[34px]";

export function CheatsheetScreen({ slug }: { slug: string }) {
  const mod = getModule();
  const index = mod.chapters.findIndex((c) => c.slug === slug);
  const ref = mod.chapters[index];
  const sheet = getCheatsheet(slug);
  const file = path.join("content", "chapters", slug, "cheatsheet.mdx");

  const toc = sheet?.body ? extractCheatsheetToc(sheet.body) : [];

  return (
    <div className="flex">
      <div className={`min-w-0 flex-1 ${wrap}`}>
        <PageHeader
          eyebrow={chapterEyebrow(index + 1, "Cheatsheet")}
          title={sheet?.title ?? `${ref.title} — Cheatsheet`}
          actions={<PrintButton />}
        />
        {sheet?.body ? (
          <Mdx source={sheet.body} file={file} />
        ) : (
          <EmptyState>
            No cheatsheet yet. Write it in <code>{file}</code>.
          </EmptyState>
        )}
        <p
          className="mt-8 rounded-[11px] border bg-subtle px-4 py-3 text-[13.5px] text-muted-foreground"
          data-print-hide
        >
          This cheatsheet is also included in{" "}
          <Link href="/formulas/" className="-mx-1 -my-3 inline-flex min-h-11 items-center px-1 font-semibold text-accent underline-offset-2 hover:underline">
            All formulas
          </Link>
          .
        </p>
        <ChapterPager slug={slug} section="cheatsheet" />
      </div>
      {toc.length > 2 ? (
        <aside
          className="sticky top-0 hidden h-screen w-[230px] shrink-0 overflow-y-auto border-l px-[22px] py-[34px] xl:block"
          data-print-hide
        >
          <TableOfContents items={toc} />
        </aside>
      ) : null}
    </div>
  );
}

export function FormulasScreen() {
  const mod = getModule();
  const sheets = mod.chapters
    .map((c, i) => ({ ref: c, number: i + 1, sheet: getCheatsheet(c.slug) }))
    .filter((s) => s.sheet?.body);

  return (
    <div className={wrap}>
      <PageHeader
        eyebrow={`${mod.title} · All formulas`}
        title="All formulas"
        meta="Every chapter cheatsheet on one page."
        actions={<PrintButton />}
      />
      {sheets.length === 0 ? (
        <EmptyState>No cheatsheets yet.</EmptyState>
      ) : (
        <div className="space-y-12">
          {sheets.map(({ ref, number, sheet }) => (
            <section key={ref.slug} aria-labelledby={`f-${ref.slug}`} className="break-inside-avoid-page">
              <div className="mb-4 flex items-baseline gap-3 border-b pb-2.5">
                <span className="font-mono text-[12.5px] text-muted-foreground">{String(number).padStart(2, "0")}</span>
                <h2 id={`f-${ref.slug}`} className="text-[1.1875rem] font-semibold tracking-[-0.015em]">
                  <Link href={`/chapters/${ref.slug}/cheatsheet/`} className="-my-2 inline-flex min-h-11 items-center hover:text-accent">
                    {ref.title}
                  </Link>
                </h2>
              </div>
              <Mdx source={sheet!.body} file={path.join("content", "chapters", ref.slug, "cheatsheet.mdx")} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
