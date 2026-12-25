// LOCKED (engine zone). Page footer: module name on the left, one link to the Sílabo docs on the right.
import { ArrowUpRight } from "lucide-react";
import { getModule } from "@/engine/content/loader";

const DOCS_URL = "https://silabo.vercel.app";

function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path fill="currentColor" fillRule="evenodd" d="M0 0H64V64H0ZM20 32H32V64H20ZM20 24H32L44 8H32Z" />
      <path className="fill-accent" d="M20 24H32L44 8H32Z" />
    </svg>
  );
}

export function SiteFooter() {
  const { title } = getModule();
  return (
    <footer className="mt-10 border-t bg-subtle" data-print-hide>
      <div className="mx-auto flex max-w-[1320px] flex-col gap-4 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-11">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold tracking-tight text-foreground">{title}</p>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">Study notes, quizzes and exercises in one place.</p>
        </div>
        <a
          href={DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex min-h-11 w-fit items-center gap-2.5 rounded-lg border bg-background px-3.5 text-[13px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
        >
          <Mark className="size-[18px] shrink-0 text-foreground" />
          <span>
            Built with <span className="font-semibold text-foreground">Sílabo</span>
          </span>
          <span className="h-4 w-px bg-border" aria-hidden="true" />
          <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
            Docs
            <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-px group-hover:-translate-y-px" aria-hidden="true" />
          </span>
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </footer>
  );
}
