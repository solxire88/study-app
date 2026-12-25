// LOCKED (engine zone). Page footer: module name on the left, Sílabo mark and docs link on the right.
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
    <footer className="border-t px-5 py-5 text-[13px] text-muted-foreground sm:px-8" data-print-hide>
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="font-medium text-foreground/80">{title}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Mark className="size-4 text-foreground" />
            <span>
              Made with <span className="font-semibold text-foreground">Sílabo</span>
            </span>
          </span>
          <a
            href={DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground sm:min-h-0"
          >
            Docs
          </a>
        </p>
      </div>
    </footer>
  );
}
