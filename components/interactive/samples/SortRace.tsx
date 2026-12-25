"use client";
// EXTENSION ZONE widget (sample module): two sorting algorithms on the same input, stepped in lockstep. Bars show the
// array, the counters show comparisons and writes. The inputs are fixed lists, so every run is identical.
//
// Usage in MDX:
//   <SortRace />
//   <SortRace left="bubble" right="merge" input="reversed" />
import { useEffect, useMemo, useState } from "react";
import { Button, Segmented, Stat } from "../lib/Controls";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx } from "../lib/math";

export type SortAlgo = "bubble" | "insertion" | "selection" | "merge";
export type SortInput = "scrambled" | "reversed" | "sorted" | "nearly";

export interface SortRaceProps {
  /** Left algorithm. Default "bubble". */
  left?: SortAlgo;
  /** Right algorithm. Default "merge". */
  right?: SortAlgo;
  /** Starting input. Default "scrambled". */
  input?: SortInput;
  title?: string;
}

const INPUTS: Record<SortInput, { label: string; data: number[] }> = {
  scrambled: { label: "Scrambled", data: [9, 4, 13, 2, 11, 7, 14, 1, 10, 5, 12, 3, 8, 6] },
  reversed: { label: "Reversed", data: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
  sorted: { label: "Sorted", data: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] },
  nearly: { label: "Nearly sorted", data: [1, 2, 4, 3, 5, 6, 8, 7, 9, 10, 12, 11, 13, 14] },
};

const ALGOS: Record<SortAlgo, { label: string; big: string }> = {
  bubble: { label: "Bubble", big: "O(n²)" },
  insertion: { label: "Insertion", big: "O(n²), O(n) if sorted" },
  selection: { label: "Selection", big: "O(n²)" },
  merge: { label: "Merge", big: "O(n log n)" },
};

interface Frame {
  arr: number[];
  hot: number[]; // indices being looked at
  cmp: number;
  writes: number;
}

/** Run an algorithm and record one frame per comparison or write. */
function record(algo: SortAlgo, input: number[]): Frame[] {
  const a = [...input];
  let cmp = 0;
  let writes = 0;
  const frames: Frame[] = [{ arr: [...a], hot: [], cmp, writes }];
  const snap = (hot: number[]) => frames.push({ arr: [...a], hot, cmp, writes });
  const n = a.length;

  if (algo === "bubble") {
    for (let end = n - 1; end > 0; end--) {
      let swapped = false;
      for (let i = 0; i < end; i++) {
        cmp++;
        snap([i, i + 1]);
        if (a[i] > a[i + 1]) {
          [a[i], a[i + 1]] = [a[i + 1], a[i]];
          writes += 2;
          swapped = true;
          snap([i, i + 1]);
        }
      }
      if (!swapped) break;
    }
  } else if (algo === "insertion") {
    for (let i = 1; i < n; i++) {
      let j = i;
      while (j > 0) {
        cmp++;
        snap([j - 1, j]);
        if (a[j - 1] <= a[j]) break;
        [a[j - 1], a[j]] = [a[j], a[j - 1]];
        writes += 2;
        snap([j - 1, j]);
        j--;
      }
    }
  } else if (algo === "selection") {
    for (let i = 0; i < n - 1; i++) {
      let min = i;
      for (let j = i + 1; j < n; j++) {
        cmp++;
        snap([min, j]);
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) {
        [a[i], a[min]] = [a[min], a[i]];
        writes += 2;
        snap([i, min]);
      }
    }
  } else {
    const sort = (lo: number, hi: number) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid, hi);
      const left = a.slice(lo, mid);
      const right = a.slice(mid, hi);
      let i = 0;
      let j = 0;
      let k = lo;
      while (i < left.length && j < right.length) {
        cmp++;
        if (left[i] <= right[j]) a[k] = left[i++];
        else a[k] = right[j++];
        writes++;
        snap([k]);
        k++;
      }
      while (i < left.length) {
        a[k] = left[i++];
        writes++;
        snap([k]);
        k++;
      }
      while (j < right.length) {
        a[k] = right[j++];
        writes++;
        snap([k]);
        k++;
      }
    };
    sort(0, n);
  }
  frames.push({ arr: [...a], hot: [], cmp, writes });
  return frames;
}

function Bars({ frame, done, label }: { frame: Frame; done: boolean; label: string }) {
  const max = 14;
  return (
    <div className="flex h-28 items-end gap-[3px] rounded-lg border bg-background px-2 pt-2 pb-1" role="img" aria-label={`${label}: ${frame.arr.join(", ")}${done ? " (sorted)" : ""}`}>
      {frame.arr.map((v, i) => (
        <div
          key={i}
          className={cx("min-w-0 flex-1 rounded-t-[2px]", done ? "bg-correct" : frame.hot.includes(i) ? "bg-accent" : "bg-muted-foreground/35")}
          style={{ height: `${(v / max) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function SortRace({ left = "bubble", right = "merge", input = "scrambled", title = "Sort race" }: SortRaceProps) {
  const [l, setL] = useState<SortAlgo>(left);
  const [r, setR] = useState<SortAlgo>(right);
  const [inp, setInp] = useState<SortInput>(input);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);

  const fl = useMemo(() => record(l, INPUTS[inp].data), [l, inp]);
  const fr = useMemo(() => record(r, INPUTS[inp].data), [r, inp]);
  const last = Math.max(fl.length, fr.length) - 1;
  const done = t >= last;

  useEffect(() => {
    if (!playing) return;
    if (t >= last) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(() => setT((x) => x + 1), 90);
    return () => clearTimeout(id);
  }, [playing, t, last]);

  const reset = () => {
    setT(0);
    setPlaying(false);
  };
  const frameL = fl[Math.min(t, fl.length - 1)];
  const frameR = fr[Math.min(t, fr.length - 1)];
  const finL = t >= fl.length - 1;
  const finR = t >= fr.length - 1;
  const win = finL && finR ? null : finL ? "left" : finR ? "right" : null;

  const panel = (side: "left" | "right", algo: SortAlgo, set: (a: SortAlgo) => void, frame: Frame, fin: boolean) => (
    <div className="min-w-0 space-y-2">
      <Segmented label={`${side} algorithm`} options={(Object.keys(ALGOS) as SortAlgo[]).map((k) => ({ value: k, label: ALGOS[k].label }))} value={algo} onChange={(a) => { set(a); reset(); }} />
      <Bars frame={frame} done={fin} label={`${ALGOS[algo].label} sort`} />
      <div className="grid grid-cols-3 gap-2 rounded-lg bg-subtle px-3 py-2">
        <Stat label="Comparisons" value={frame.cmp} tone={fin ? "correct" : undefined} />
        <Stat label="Writes" value={frame.writes} />
        <Stat label="Growth" value={<span className="text-[12px] font-medium">{ALGOS[algo].big}</span>} />
      </div>
    </div>
  );

  return (
    <WidgetFrame
      title={title}
      hint="Both algorithms see the same 14 numbers and advance one step at a time (a step is a comparison or a swap). Accent bars are being compared; green means sorted."
      footer={
        <>
          <Segmented label="Input" options={(Object.keys(INPUTS) as SortInput[]).map((k) => ({ value: k, label: INPUTS[k].label }))} value={inp} onChange={(i) => { setInp(i); reset(); }} />
          <div className="ml-auto flex gap-1">
            <Button variant="primary" onClick={() => (done ? (reset(), setPlaying(true)) : setPlaying(!playing))}>
              {playing ? "Pause" : done ? "Replay" : "Play"}
            </Button>
            <Button disabled={done} onClick={() => setT((x) => Math.min(last, x + 1))}>
              Step
            </Button>
            <Button onClick={reset}>Reset</Button>
          </div>
        </>
      }
    >
      <div className="grid gap-4 @2xl:grid-cols-2">
        {panel("left", l, setL, frameL, finL)}
        {panel("right", r, setR, frameR, finR)}
      </div>
      <p className="mt-3 rounded-lg border px-3 py-2 text-[13px]" aria-live="polite">
        {finL && finR
          ? `Both done. ${ALGOS[l].label}: ${frameL.cmp} comparisons. ${ALGOS[r].label}: ${frameR.cmp} comparisons.`
          : win
            ? `${ALGOS[win === "left" ? l : r].label} sort has finished first, in ${t} steps.`
            : `Step ${t} of ${last}.`}
      </p>
    </WidgetFrame>
  );
}
