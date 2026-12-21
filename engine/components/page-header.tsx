// LOCKED (engine zone). Page title block: muted eyebrow ("Chapter 01 · Lesson"), bold title, meta line, actions.
export function PageHeader({
  eyebrow,
  title,
  meta,
  actions,
}: {
  eyebrow?: React.ReactNode;
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <div className="mb-1.5 text-[12.5px] text-muted-foreground">{eyebrow}</div> : null}
        <h1 className="text-[1.375rem] leading-tight font-bold tracking-[-0.02em] sm:text-[1.6875rem]">{title}</h1>
        {meta ? <p className="mt-1 text-[13.5px] text-muted-foreground">{meta}</p> : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 gap-2" data-print-hide>
          {actions}
        </div>
      ) : null}
    </header>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed px-5 py-8 text-center text-sm text-muted-foreground">{children}</div>;
}

export const capsClass = "text-[11px] font-semibold tracking-[0.09em] text-muted-foreground uppercase";

export function chapterEyebrow(number: number, label: string) {
  return `Chapter ${String(number).padStart(2, "0")} · ${label}`;
}
