"use client";
// LOCKED (engine zone). Desktop sidebar + the same navigation reused inside the mobile drawer.
import Link from "next/link";
import { BookMarked, Check, ClipboardCheck, Layers, List } from "lucide-react";
import { useNav, type ClientNavChapter } from "./nav-context";
import { useActiveRoute } from "./use-active-route";
import { ThemeToggle } from "./theme";
import { ProgressIndicator } from "./progress-indicator";
import { useProgress } from "@/engine/lib/progress";
import { chapterTabs, cn } from "@/engine/lib/utils";

const caps = "text-[11px] font-semibold tracking-[0.09em] text-muted-foreground uppercase";

function TopLink({ href, active, icon: Icon, children }: { href: string; active: boolean; icon: typeof List; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] transition-colors lg:min-h-9",
        active ? "bg-accent-soft font-semibold text-accent" : "text-foreground/80 hover:bg-background hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </Link>
  );
}

function ChapterItem({ ch, open, activeSection, done }: { ch: ClientNavChapter; open: boolean; activeSection: string | null; done: boolean }) {
  return (
    <li>
      <Link
        href={`/chapters/${ch.slug}/`}
        aria-current={open && activeSection === "lesson" ? "page" : undefined}
        className={cn(
          "flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] leading-snug transition-colors lg:min-h-9",
          open ? "bg-accent-soft font-semibold text-accent" : "text-foreground/80 hover:bg-background hover:text-foreground",
        )}
      >
        <span className={cn("w-[18px] shrink-0 font-mono text-xs font-semibold tabular-nums", open ? "text-accent" : "text-muted-foreground")}>
          {String(ch.number).padStart(2, "0")}
        </span>
        <span className="flex-1">{ch.title}</span>
        {done ? <Check className="size-3.5 shrink-0 animate-fade-in text-correct" aria-label="Done" /> : null}
      </Link>
      {open ? (
        <ul className="my-0.5 animate-fade-in" aria-label={`${ch.title} sections`}>
          {chapterTabs(ch).map((tab) => (
            <li key={tab.key}>
              <Link
                href={tab.href}
                aria-current={tab.match(activeSection) ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center rounded-lg pr-2.5 pl-[38px] text-[12.5px] transition-colors lg:min-h-8",
                  tab.match(activeSection) ? "font-semibold text-accent" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function SidebarContent() {
  const { title, chapters } = useNav();
  const { path, slug: activeSlug, section: activeSection } = useActiveRoute();
  const { isDone } = useProgress();

  return (
    <div className="flex h-full flex-col px-3.5 pt-5 pb-3">
      <div className="px-2.5 pb-4">
        <p className={caps}>Module</p>
        <Link href="/" className="mt-1.5 block pr-10 text-[15px] leading-snug font-semibold tracking-tight lg:pr-0">
          {title}
        </Link>
      </div>

      <nav aria-label="Module" className="-mx-1 flex-1 overflow-y-auto px-1 pb-4">
        <ul className="space-y-px">
          <li>
            <TopLink href="/" active={path === "/"} icon={List}>All chapters</TopLink>
          </li>
          <li>
            <TopLink href="/exam/" active={path === "/exam/"} icon={ClipboardCheck}>Exam</TopLink>
          </li>
          <li>
            <TopLink href="/cards/" active={path === "/cards/"} icon={Layers}>Cards</TopLink>
          </li>
          <li>
            <TopLink href="/formulas/" active={path === "/formulas/"} icon={BookMarked}>All formulas</TopLink>
          </li>
        </ul>

        <p className={cn(caps, "px-2.5 pt-5 pb-2")}>Chapters</p>
        <ul className="space-y-px">
          {chapters.map((ch) => (
            <ChapterItem key={ch.slug} ch={ch} open={ch.slug === activeSlug} activeSection={activeSection} done={isDone(ch.slug)} />
          ))}
        </ul>
      </nav>

      <div className="flex items-end gap-3 border-t px-2.5 pt-3">
        <ProgressIndicator />
        <ThemeToggle />
      </div>
    </div>
  );
}

/** Desktop only. The hidden state is the data-sidebar attribute on <html>, see globals.css and sidebar-toggle.tsx. */
export function Sidebar() {
  return (
    <aside id="app-sidebar" className="app-sidebar fixed inset-y-0 left-0 hidden w-[264px] border-r bg-sidebar lg:block" data-print-hide>
      <SidebarContent />
    </aside>
  );
}
