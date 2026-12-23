"use client";
// LOCKED (engine zone). Phone/tablet chrome: top bar (menu + title + theme) and bottom tab bar.
import { useState } from "react";
import Link from "next/link";
import { AlignLeft, BookOpen, List, Menu, SquareCheck } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/engine/ui/sheet";
import { chapterTabs, cn } from "@/engine/lib/utils";
import { useNav } from "./nav-context";
import { useActiveRoute } from "./use-active-route";
import { SidebarContent } from "./sidebar";
import { ThemeToggle } from "./theme";

export function MobileTopBar() {
  const { title, chapters } = useNav();
  const { slug } = useActiveRoute();
  const chapter = chapters.find((c) => c.slug === slug);
  const [open, setOpen] = useState(false);

  return (
    <header
      className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b bg-background/95 px-3 backdrop-blur lg:hidden"
      data-print-hide
    >
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border text-foreground/75 dark:bg-muted"
          aria-label="Open navigation"
        >
          <Menu className="size-[18px]" aria-hidden="true" />
        </SheetTrigger>
        <SheetContent
          // Start on the current page's link, or on the close button. Radix returns focus to the menu button on close.
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const panel = e.currentTarget as HTMLElement;
            panel.querySelector<HTMLElement>("a[aria-current='page'], [data-sheet-close]")?.focus();
          }}
          // Any link closes the menu, including the one to the page already open.
          onClick={(e) => {
            if ((e.target as HTMLElement).closest("a")) setOpen(false);
          }}
        >
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent />
        </SheetContent>
      </Sheet>
      <Link href={chapter ? `/chapters/${chapter.slug}/` : "/"} className="min-w-0 flex-1">
        {chapter ? (
          <span className="block text-[10.5px] tracking-[0.06em] text-muted-foreground uppercase">
            Chapter {String(chapter.number).padStart(2, "0")}
          </span>
        ) : null}
        <span className="block truncate text-sm font-semibold">{chapter ? chapter.title : title}</span>
      </Link>
      <ThemeToggle />
    </header>
  );
}

const ICONS = { lesson: BookOpen, quiz: SquareCheck, exercises: List, cheatsheet: AlignLeft } as const;

export function MobileTabBar() {
  const { chapters } = useNav();
  const { slug, section } = useActiveRoute();
  const chapter = chapters.find((c) => c.slug === slug);
  if (!chapter) return null;

  return (
    <>
      {/* Reserves room under the page so the fixed bar never covers content. */}
      <div aria-hidden className="h-[calc(6rem+env(safe-area-inset-bottom))] lg:hidden print:hidden" />
      <nav
        aria-label="Chapter sections"
        className="fixed inset-x-0 bottom-0 z-40 border-t bg-subtle/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        data-print-hide
      >
        <ul className="flex">
          {chapterTabs(chapter).map((tab) => {
            const Icon = ICONS[tab.key];
            const active = tab.match(section);
            return (
              <li key={tab.key} className="flex-1">
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px]",
                    active ? "font-semibold text-accent" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-[19px]" aria-hidden="true" />
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
