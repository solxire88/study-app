"use client";
// LOCKED (engine zone). Parses the current path into { chapter slug, section }.
import { usePathname } from "next/navigation";
import type { SectionKind } from "@/engine/content/loader";

export function useActiveRoute(): { path: string; slug: string | null; section: SectionKind | null } {
  const raw = usePathname() ?? "/";
  const path = raw.endsWith("/") ? raw : `${raw}/`;
  const m = /^\/chapters\/([^/]+)\/(?:(quiz|td|tp|cheatsheet)\/)?$/.exec(path);
  if (!m) return { path, slug: null, section: null };
  return { path, slug: m[1], section: (m[2] as SectionKind | undefined) ?? "lesson" };
}
