"use client";
// LOCKED (engine zone). Fenced code in MDX: a small "cell" with a language label and a copy button.
// Blocks fenced as output / stdout / console / result render as an output cell under the code.
import { Children, isValidElement, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/engine/lib/utils";
import { toast } from "@/engine/lib/toast";

/** Copies `text`. Returns false, and says so on screen, when the browser blocks the clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast("Could not copy: the browser blocked the clipboard. Select the text and copy it by hand.");
    return false;
  }
}

/** Copies `text` and says "Copied" for a moment. With `message`, a toast confirms it instead. */
export function CopyButton({ text, label = "Copy", message, className }: { text: string; label?: string; message?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    if (!(await copyText(text))) return;
    if (message) toast(message);
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={copy}
      data-print-hide
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:bg-background hover:text-foreground",
        className,
      )}
    >
      {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      <span aria-live={message ? undefined : "polite"}>{copied && !message ? "Copied" : label}</span>
    </button>
  );
}

function nodeText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return nodeText(node.props.children);
  return "";
}

const OUTPUT_LANGS = new Set(["output", "stdout", "console", "result", "out"]);

export function CodeBlock(props: React.ComponentProps<"pre">) {
  const first = Children.toArray(props.children)[0];
  const className = isValidElement<{ className?: string }>(first) ? (first.props.className ?? "") : "";
  const lang = /language-([\w+-]+)/.exec(className)?.[1];
  const text = nodeText(props.children).replace(/\n$/, "");
  const isOutput = lang !== undefined && OUTPUT_LANGS.has(lang);

  return (
    <div className={cn("code-cell my-4 overflow-hidden rounded-lg border", isOutput ? "code-cell-output border-l-2 border-l-accent bg-background" : "bg-subtle")}>
      <div className="flex min-h-11 items-center justify-between gap-2 border-b pr-1 pl-3.5">
        <span className="text-xs text-muted-foreground">{isOutput ? "Output" : (lang ?? "Code")}</span>
        <CopyButton text={text} />
      </div>
      <pre {...props} />
    </div>
  );
}
