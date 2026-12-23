// LOCKED (engine zone). Lesson: info boxes, MDX body, right-hand TOC.
import path from "node:path";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getChapterRef, getLesson } from "@/engine/content/loader";
import { extractToc } from "@/engine/content/toc";
import { Mdx } from "@/engine/mdx/render";
import { InfoBox } from "@/engine/components/info-box";
import { ChapterPager } from "@/engine/components/chapter-pager";
import { MarkDoneButton } from "@/engine/components/actions";
import { EmptyState, PageHeader, chapterEyebrow } from "@/engine/components/page-header";
import { TableOfContents } from "@/engine/components/toc";
import { Button } from "@/engine/ui/button";

function ItemList({ items, file }: { items: string[]; file: string }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-prose marker:text-muted-foreground">
      {items.map((it, i) => (
        <li key={i}>
          <Mdx source={it} file={file} tight />
        </li>
      ))}
    </ul>
  );
}

export function LessonScreen({ slug }: { slug: string }) {
  const ref = getChapterRef(slug)!;
  const lesson = getLesson(slug);
  const file = path.join("content", "chapters", slug, "lesson.mdx");
  const fm = lesson?.frontmatter ?? {};
  const body = lesson?.body.trim() ?? "";
  const toc = extractToc(body);
  const hasBoxes = !!(fm.objectives?.length || fm.prerequisites?.length || fm.tldr);

  return (
    <div className="flex">
      <article className="min-w-0 flex-1 px-5 py-6 sm:px-8 lg:px-11 lg:py-[34px]">
        <div className="mx-auto max-w-[720px]">
          <PageHeader
            eyebrow={chapterEyebrow(ref.index + 1, "Lesson")}
            title={fm.title ?? ref.title}
            meta={fm.readingMinutes ? `≈ ${fm.readingMinutes} min read` : undefined}
          />

          {hasBoxes ? (
            <div className="mb-8 space-y-2.5">
              {fm.objectives?.length ? (
                <InfoBox title="Learning objectives" kind="objectives" defaultOpen>
                  <ItemList items={fm.objectives} file={`${file} (objectives)`} />
                </InfoBox>
              ) : null}
              {fm.prerequisites?.length ? (
                <InfoBox title="Prerequisites" kind="prerequisites">
                  <ItemList items={fm.prerequisites} file={`${file} (prerequisites)`} />
                </InfoBox>
              ) : null}
              {fm.tldr ? (
                <InfoBox title="TL;DR" kind="tldr">
                  <Mdx source={fm.tldr} file={`${file} (tldr)`} tight className="text-prose" />
                </InfoBox>
              ) : null}
            </div>
          ) : null}

          {body ? (
            <Mdx source={body} file={file} />
          ) : (
            <EmptyState>
              This lesson is empty. Write it in <code>{file}</code>.
            </EmptyState>
          )}

          <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t pt-6" data-print-hide>
            <MarkDoneButton slug={slug} />
            <Button asChild variant="soft">
              <Link href={`/chapters/${slug}/quiz/`}>
                Quiz <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </Button>
          </footer>
          <ChapterPager slug={slug} section="lesson" />
        </div>
      </article>

      {toc.length ? (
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
