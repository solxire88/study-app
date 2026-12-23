"use client";
// LOCKED (engine zone). Right-hand "On this page" list that tracks the scroll position.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { TocItem } from "@/engine/content/toc";
import { cn } from "@/engine/lib/utils";
import { useRememberPlace } from "./continue";

export function TableOfContents({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null);
  const remember = useRememberPlace();
  const listRef = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number } | null>(null);

  // One marker that slides to the active entry, instead of a border that jumps between links.
  useLayoutEffect(() => {
    const link = active ? listRef.current?.querySelector<HTMLElement>(`a[href="#${CSS.escape(active)}"]`) : null;
    setMarker(link ? { top: link.offsetTop, height: link.offsetHeight } : null);
  }, [active, items]);

  useEffect(() => {
    let frame = 0;
    let place = "";
    const update = () => {
      frame = 0;
      let current: string | null = items[0]?.id ?? null;
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= Math.max(120, window.innerHeight / 3)) current = item.id;
      }
      // At the very bottom, highlight the last heading even if it never reached the top.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = items[items.length - 1]?.id ?? current;
      }
      setActive(current);
      // "Continue" on the home page returns to this heading (or to the top of the page).
      const item = window.scrollY > 200 ? items.find((i) => i.id === current) : undefined;
      if (place !== (item?.id ?? "")) {
        place = item?.id ?? "";
        remember(place, item?.text);
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [items, remember]);

  return (
    <nav aria-label="On this page">
      <p className="mb-3 text-[11px] font-semibold tracking-[0.09em] text-muted-foreground uppercase">On this page</p>
      <ul ref={listRef} className="relative border-l">
        {marker ? (
          <span
            aria-hidden="true"
            className="absolute -left-px w-0.5 rounded-full bg-accent transition-[top,height] duration-300 ease-out"
            style={{ top: marker.top, height: marker.height }}
          />
        ) : null}
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={active === item.id ? "location" : undefined}
              className={cn(
                "block py-1.5 text-[13px] leading-snug transition-colors duration-200",
                item.depth === 3 ? "pl-6" : "pl-3.5",
                active === item.id ? "font-medium text-accent" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
