"use client";
// EXTENSION ZONE widget: editable JavaScript snippet with a Run button.
//
// Usage in MDX (preferred: a fenced block inside the tag keeps indentation exactly):
//   <CodePlayground title="Sigmoid">
//   ```js
//   const sigmoid = (z) => 1 / (1 + Math.exp(-z));
//   console.log(sigmoid(0));
//   ```
//   </CodePlayground>
// The engine turns that fence into the `code` prop. `code="..."` also works for one-liners.
//
// - The editor is Sandpack's CodeMirror editor, lazy-loaded only when the block scrolls into view.
// - Code runs in a throw-away Web Worker on the reader's machine: offline, deterministic,
//   no network, killed after 3 s. console.log/warn/error output is captured.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { SandpackTheme } from "@codesandbox/sandpack-react";

export interface CodePlaygroundProps {
  /** Initial JavaScript source. */
  code: string;
  title?: string;
}

type LogLine = { kind: "log" | "warn" | "error"; text: string };

const TIMEOUT_MS = 3000;
/** Editor line height: 13.5px x 1.6, see `theme` below. */
const LINE_PX = 21.6;

const WORKER_SOURCE = `
self.onmessage = (e) => {
  const logs = [];
  const fmt = (v) => {
    if (typeof v === "string") return v;
    if (typeof v === "number" || typeof v === "bigint" || typeof v === "undefined") return String(v);
    try { return JSON.stringify(v); } catch { return String(v); }
  };
  const push = (kind) => (...args) => logs.push({ kind, text: args.map(fmt).join(" ") });
  const sandboxConsole = { log: push("log"), info: push("log"), warn: push("warn"), error: push("error") };
  try {
    new Function("console", e.data)(sandboxConsole);
  } catch (err) {
    logs.push({ kind: "error", text: String(err) });
  }
  self.postMessage(logs);
};`;

function runInWorker(code: string): Promise<LogLine[]> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
    const worker = new Worker(url);
    const done = (logs: LogLine[]) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(logs);
    };
    const timer = setTimeout(
      () => done([{ kind: "error", text: `Stopped: the code ran longer than ${TIMEOUT_MS / 1000} s.` }]),
      TIMEOUT_MS,
    );
    worker.onmessage = (e: MessageEvent<LogLine[]>) => done(e.data);
    worker.onerror = (e) => done([{ kind: "error", text: e.message }]);
    worker.postMessage(code);
  });
}

// Colours are CSS variables, so the editor follows the light/dark theme automatically.
const theme: SandpackTheme = {
  colors: {
    surface1: "var(--background)",
    surface2: "var(--border)",
    surface3: "var(--subtle)",
    clickable: "var(--muted-foreground)",
    base: "var(--foreground)",
    disabled: "var(--muted-foreground)",
    hover: "var(--foreground)",
    accent: "var(--accent)",
    error: "var(--wrong)",
    errorSurface: "var(--wrong-soft)",
  },
  syntax: {
    plain: "var(--foreground)",
    comment: { color: "var(--muted-foreground)", fontStyle: "italic" },
    keyword: "var(--accent)",
    tag: "var(--accent)",
    punctuation: "var(--muted-foreground)",
    definition: "var(--foreground)",
    property: "var(--foreground)",
    static: "var(--correct)",
    string: "var(--correct)",
  },
  font: {
    body: "var(--font-sans)",
    mono: '"JetBrains Mono Variable", ui-monospace, monospace',
    size: "13.5px",
    lineHeight: "1.6",
  },
};

const Editor = dynamic(
  () =>
    import("@codesandbox/sandpack-react").then((sp) => {
      function Sync({ onChange }: { onChange: (code: string) => void }) {
        const { code } = sp.useActiveCode();
        useEffect(() => onChange(code), [code, onChange]);
        return null;
      }
      function SandpackEditor({ code, onChange }: { code: string; onChange: (code: string) => void }) {
        return (
          <sp.SandpackProvider
            template="vanilla"
            theme={theme}
            files={{ "/index.js": code }}
            options={{ activeFile: "/index.js", visibleFiles: ["/index.js"], autorun: false }}
          >
            <sp.SandpackCodeEditor showLineNumbers showTabs={false} showRunButton={false} />
            <Sync onChange={onChange} />
          </sp.SandpackProvider>
        );
      }
      return SandpackEditor;
    }),
  { ssr: false, loading: () => <EditorPlaceholder /> },
);

function EditorPlaceholder() {
  return <div className="px-4 py-3 font-mono text-sm text-muted-foreground">Loading editor…</div>;
}

export function CodePlayground({ code = "", title }: CodePlaygroundProps) {
  const initial = code.trim();
  // Reserve the editor's height (lines plus its 16px paddings), so the page does not move when it loads.
  const editorHeight = initial.split("\n").length * LINE_PX + 32;
  const hostRef = useRef<HTMLDivElement>(null);
  const currentCode = useRef(initial);
  const [visible, setVisible] = useState(false);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<LogLine[] | null>(null);

  // Lazy: only load Sandpack when the block is near the viewport.
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onChange = useCallback((c: string) => {
    currentCode.current = c;
  }, []);

  const run = async () => {
    setRunning(true);
    setOutput(await runInWorker(currentCode.current));
    setRunning(false);
  };

  return (
    <div ref={hostRef} data-widget className="my-[18px] overflow-hidden rounded-xl border border-accent-border bg-accent-faint" data-print-hide>
      <div className="flex items-center justify-between gap-2 py-1.5 pr-1.5 pl-[18px]">
        <span className="flex items-center gap-2 text-[13px] font-semibold text-accent">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[15px] fill-none stroke-current stroke-2">
            <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" />
          </svg>
          {title ?? "Code playground"}
        </span>
        <button
          type="button"
          onClick={run}
          disabled={running}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[9px] bg-accent px-4 text-[13.5px] font-semibold text-accent-foreground disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 fill-current">
            <path d="M4 2.5v11l9-5.5z" />
          </svg>
          {running ? "Running…" : "Run"}
        </button>
      </div>
      <div
        style={{ minHeight: editorHeight + 2 }}
        // Sandpack guesses light or dark from the theme colours and cannot read CSS variables: follow the app instead.
        className="border-y border-accent-border bg-background [&_.sp-wrapper]:![color-scheme:inherit] [&_.cm-gutterElement]:!text-[11.5px] [&_.cm-gutterElement]:!leading-[21.6px]"
      >
        {visible ? <Editor code={initial} onChange={onChange} /> : <EditorPlaceholder />}
      </div>
      <div aria-live="polite">
        {output === null ? (
          <p className="!m-0 px-[18px] py-2.5 text-xs !text-muted-foreground">Output appears here. Press Run.</p>
        ) : (
          <pre className="!m-0 max-h-60 overflow-auto !rounded-none !border-0 !bg-transparent px-[18px] py-2.5 font-mono text-[13px] leading-relaxed">
            {output.length === 0 ? (
              <span className="text-muted-foreground">(no output — use console.log)</span>
            ) : (
              output.map((l, i) => (
                <div key={i} className={l.kind === "error" ? "text-wrong" : l.kind === "warn" ? "text-muted-foreground" : undefined}>
                  {l.text}
                </div>
              ))
            )}
          </pre>
        )}
      </div>
    </div>
  );
}
