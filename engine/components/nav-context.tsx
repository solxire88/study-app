"use client";
// LOCKED (engine zone). Makes the serialisable navigation data available to client components.
import { createContext, useContext } from "react";
import type { NavData, NavChapter } from "@/engine/content/loader";

export type ClientNavChapter = NavChapter;

const NavContext = createContext<NavData | null>(null);

export function NavProvider({ value, children }: { value: NavData; children: React.ReactNode }) {
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): NavData {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav must be used inside <NavProvider>");
  return ctx;
}
