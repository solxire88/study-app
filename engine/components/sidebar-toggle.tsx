"use client";
// LOCKED (engine zone). Hides and shows the desktop sidebar (button, or the "[" key). Remembered per device.
// The state is `data-sidebar="hidden"` on <html>: globals.css does the layout and the slide, and an inline
// script in the root layout sets it before the first paint.
import { useEffect } from "react";
import { PanelLeft } from "lucide-react";
import { useNav } from "./nav-context";
import { readKey, usePersisted, writeKey } from "@/engine/lib/persisted";
import { dialogOpen, inField, inWidget, withModifier } from "@/engine/lib/keys";

export function SidebarToggle() {
  const { storageKey } = useNav();
  const key = `${storageKey}:sidebar`;
  const [value] = usePersisted(key);
  const hidden = value === "hidden";

  // Read the stored value, not `value`: during hydration `value` is still the server's empty string.
  useEffect(() => {
    if (readKey(key) === "hidden") document.documentElement.dataset.sidebar = "hidden";
    else delete document.documentElement.dataset.sidebar;
  }, [key, value]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "[" || e.repeat || withModifier(e) || inField(e) || inWidget(e) || dialogOpen()) return;
      if (!window.matchMedia("(min-width: 64rem)").matches) return;
      e.preventDefault();
      writeKey(key, readKey(key) === "hidden" ? "" : "hidden");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);

  const label = hidden ? "Show sidebar" : "Hide sidebar";
  return (
    <button
      type="button"
      onClick={() => writeKey(key, hidden ? "" : "hidden")}
      aria-label={label}
      aria-expanded={!hidden}
      aria-controls="app-sidebar"
      aria-keyshortcuts="["
      title={`${label} ([)`}
      data-print-hide
      className="app-sidebar-toggle fixed top-2 left-[264px] z-30 hidden size-11 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground focus-visible:-outline-offset-4 lg:inline-flex"
    >
      <PanelLeft className="size-[18px]" aria-hidden="true" />
    </button>
  );
}
