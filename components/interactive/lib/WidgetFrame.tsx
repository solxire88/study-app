// Shared helper (not registered): the card every interactive widget sits in. Title bar, body, optional controls bar.
// The body is a size container, so widgets lay out by their own width (@lg:, @xl:...), not the viewport's:
// the same widget works in a wide lesson column and in a narrow exercise solution panel.
import { cx } from "./math";

export interface WidgetFrameProps {
  title: string;
  /** One short line under the title: what to try. */
  hint?: React.ReactNode;
  /** Controls bar under the body (buttons, step counter). */
  footer?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

export function WidgetFrame({ title, hint, footer, className, children }: WidgetFrameProps) {
  return (
    <section
      data-widget
      aria-label={title}
      className={cx(
        "my-5 break-inside-avoid overflow-hidden rounded-xl border bg-background text-[13.5px] leading-normal text-foreground",
        className,
      )}
    >
      <header className="border-b bg-subtle px-4 py-2.5">
        <div className="flex items-center gap-2 text-[13px] font-semibold">
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 fill-none stroke-accent stroke-[1.6]">
            <circle cx="3" cy="8" r="2" />
            <circle cx="13" cy="3.5" r="2" />
            <circle cx="13" cy="12.5" r="2" />
            <path d="M5 7.2 11 4.3M5 8.8l6 2.9" />
          </svg>
          {title}
        </div>
        {hint ? <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div> : null}
      </header>
      <div className="@container p-4">{children}</div>
      {footer ? <div className="flex flex-wrap items-center gap-2 border-t px-3 py-1.5">{footer}</div> : null}
    </section>
  );
}
