"use client";
// LOCKED (engine zone). Shared rules for page-wide keyboard shortcuts: when to stay out of the way.

const FIELD = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const CONTROL = `${FIELD}, button, a[href], summary, [role='button'], [role='slider'], [role='tab'], [role='menuitem']`;

const closest = (target: EventTarget | null, selector: string) => target instanceof Element && target.closest(selector) !== null;

export const inField = (e: KeyboardEvent) => closest(e.target, FIELD);
export const onControl = (e: KeyboardEvent) => closest(e.target, CONTROL);
/** Widgets carry data-widget (WidgetFrame, StepReveal and CodePlayground set it). */
export const inWidget = (e: KeyboardEvent) => closest(e.target, "[data-widget]");

/** True for Ctrl, Alt or Meta combinations. AltGr is allowed: French keyboards need it to type "[". */
export const withModifier = (e: KeyboardEvent) => (e.ctrlKey || e.altKey || e.metaKey) && !e.getModifierState("AltGraph");

/** A dialog (image viewer, mobile menu) is open and owns the keyboard. */
export const dialogOpen = () => document.querySelector("dialog[open], [role='dialog']") !== null;

/** Focus, or the last click, is in a code block or in something that scrolls sideways: arrows belong to it. */
export function inSideScroller(e: KeyboardEvent): boolean {
  const target = e.target === document.body ? (window.getSelection()?.anchorNode ?? null) : e.target;
  let el = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
  if (el?.closest("pre, .code-cell")) return true;
  for (; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  }
  return false;
}
