"use client";
// Shared helper (not registered): TeX that changes with widget state, rendered with KaTeX in the browser.
// KaTeX's JavaScript loads lazily, once, the first time a LiveTex mounts; its CSS is already global.
import { useEffect, useMemo, useState } from "react";

type Katex = (typeof import("katex"))["default"];

let katexPromise: Promise<Katex> | null = null;
const loadKatex = () => (katexPromise ??= import("katex").then((m) => m.default));

export interface LiveTexProps {
  tex: string;
  /** Display mode: centred block, larger operators. */
  display?: boolean;
  className?: string;
}

export function LiveTex({ tex, display = false, className }: LiveTexProps) {
  const [katex, setKatex] = useState<Katex | null>(null);

  useEffect(() => {
    let alive = true;
    loadKatex().then((k) => {
      if (alive) setKatex(() => k);
    });
    return () => {
      alive = false;
    };
  }, []);

  const html = useMemo(
    () => (katex ? katex.renderToString(tex, { displayMode: display, throwOnError: false, strict: "ignore", output: "htmlAndMathml" }) : null),
    [katex, tex, display],
  );

  if (html === null) {
    // Same height as the rendered math, so nothing jumps when KaTeX arrives.
    return <span className={className} aria-busy="true" style={{ display: display ? "block" : "inline-block", minHeight: display ? "2.6em" : "1.2em" }} />;
  }
  return <span className={className} style={display ? { display: "block" } : undefined} dangerouslySetInnerHTML={{ __html: html }} />;
}
