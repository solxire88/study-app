"use client";
// EXTENSION ZONE widget (sample module): binary search on a sorted list, one probe at a time. Each step halves the
// window [lo, hi]; the counter compares it with a linear scan.
//
// Usage in MDX:
//   <BinarySearchTrace />
//   <BinarySearchTrace target={46} />
import { useMemo, useState } from "react";
import { Button, Segmented, Stat } from "../lib/Controls";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx } from "../lib/math";

export interface BinarySearchTraceProps {
  /** Starting target. Default 37. Use a value that is not in the list (for example 40) to see a failed search. */
  target?: number;
  title?: string;
}

// 32 sorted values, fixed: 3, 7, 10, 14, ...
const DATA = [3, 7, 10, 14, 17, 21, 25, 28, 31, 34, 37, 41, 44, 46, 50, 53, 57, 60, 63, 67, 70, 74, 77, 81, 84, 88, 91, 95, 98, 102, 105, 109];
const TARGETS = [37, 98, 3, 40];

interface Probe {
  lo: number;
  hi: number;
  mid: number;
  verdict: "found" | "left" | "right";
}

function trace(target: number): { probes: Probe[]; found: number } {
  const probes: Probe[] = [];
  let lo = 0;
  let hi = DATA.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (DATA[mid] === target) {
      probes.push({ lo, hi, mid, verdict: "found" });
      return { probes, found: mid };
    }
    if (DATA[mid] < target) {
      probes.push({ lo, hi, mid, verdict: "right" });
      lo = mid + 1;
    } else {
      probes.push({ lo, hi, mid, verdict: "left" });
      hi = mid - 1;
    }
  }
  return { probes, found: -1 };
}

export function BinarySearchTrace({ target = 37, title = "Binary search, one probe at a time" }: BinarySearchTraceProps) {
  const [tg, setTg] = useState(target);
  const [k, setK] = useState(0); // number of probes revealed
  const { probes, found } = useMemo(() => trace(tg), [tg]);
  const shown = probes.slice(0, k);
  const cur = shown[shown.length - 1];
  const finished = k >= probes.length;
  const lin = found === -1 ? DATA.length : found + 1;

  // The still-possible window after the revealed probes.
  let lo = 0;
  let hi = DATA.length - 1;
  if (cur) {
    if (cur.verdict === "right") {
      lo = cur.mid + 1;
      hi = cur.hi;
    } else if (cur.verdict === "left") {
      lo = cur.lo;
      hi = cur.mid - 1;
    } else {
      lo = hi = cur.mid;
    }
  }
  const probed = new Set(shown.map((p) => p.mid));

  const targets = TARGETS.includes(tg) ? TARGETS : [...TARGETS, tg];

  return (
    <WidgetFrame
      title={title}
      hint="Each probe looks at the middle of the window that can still hold the target, then throws away half of it."
      footer={
        <>
          <Segmented label="Target" options={targets.map((v) => ({ value: String(v), label: DATA.includes(v) ? String(v) : `${v} (absent)` }))} value={String(tg)} onChange={(v) => { setTg(Number(v)); setK(0); }} />
          <div className="ml-auto flex gap-1">
            <Button variant="primary" disabled={finished} onClick={() => setK(k + 1)}>
              Next probe
            </Button>
            <Button disabled={finished} onClick={() => setK(probes.length)}>
              Run to the end
            </Button>
            <Button onClick={() => setK(0)}>Reset</Button>
          </div>
        </>
      }
    >
      <div className="grid grid-cols-8 gap-1 @lg:grid-cols-16" role="list" aria-label="Sorted list">
        {DATA.map((v, i) => {
          const inWindow = i >= lo && i <= hi;
          const isMid = cur?.mid === i;
          const isFound = finished && found === i;
          return (
            <div
              key={v}
              role="listitem"
              className={cx(
                "flex h-11 min-w-0 flex-col items-center justify-center rounded-md border text-[12px] tabular-nums transition-colors duration-150",
                isFound ? "border-correct bg-correct-soft font-semibold" : isMid ? "border-accent bg-accent text-accent-foreground font-semibold" : probed.has(i) ? "border-border bg-muted text-muted-foreground line-through" : inWindow ? "bg-background" : "border-transparent bg-subtle text-muted-foreground/50",
              )}
            >
              {v}
              <span className="text-[9px] leading-none opacity-60">{i}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3 rounded-lg bg-subtle px-3 py-2.5">
        <Stat label="Probes" value={k} tone={finished ? "correct" : "accent"} />
        <Stat label="Window size" value={Math.max(0, hi - lo + 1)} />
        <Stat label="Linear scan would need" value={lin} />
      </div>
      <p className="mt-3 rounded-lg border px-3 py-2 text-[13px]" aria-live="polite">
        {!cur
          ? `Looking for ${tg} among ${DATA.length} sorted values. The window is the whole list, indices 0 to ${DATA.length - 1}.`
          : cur.verdict === "found"
            ? `Probe ${k}: index ${cur.mid} holds ${DATA[cur.mid]}. Found ${tg} in ${k} probes; a linear scan needs ${lin}.`
            : `Probe ${k}: index (${cur.lo}+${cur.hi})/2 = ${cur.mid} holds ${DATA[cur.mid]}, which is ${cur.verdict === "right" ? "smaller" : "larger"} than ${tg}. Keep ${cur.verdict === "right" ? "the right" : "the left"} half${finished ? "" : `: indices ${lo} to ${hi}.`}${finished && found === -1 ? ` The window is now empty, so ${tg} is not in the list. Total: ${k} probes, never more than ⌊log₂ 32⌋ + 1 = 6.` : ""}`}
      </p>
    </WidgetFrame>
  );
}
