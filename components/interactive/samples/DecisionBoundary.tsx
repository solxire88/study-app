"use client";
// EXTENSION ZONE widget (sample module): what a single neuron can separate. The neuron says "1" where
// w1·x1 + w2·x2 + b > 0 (shaded side). Tune the weights by hand or run the perceptron rule, on AND, OR or XOR.
//
// Usage in MDX:
//   <DecisionBoundary />
//   <DecisionBoundary dataset="xor" w={[1, 1]} b={-0.5} datasets={["and", "xor"]} />
import { useState } from "react";
import { Button, Segmented, Slider, Stat } from "../lib/Controls";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx, fmt, scale } from "../lib/math";

export type GateDataset = "and" | "or" | "xor";

export interface DecisionBoundaryProps {
  /** Starting dataset. Default "and". */
  dataset?: GateDataset;
  /** Which datasets the switcher offers. Default all three. */
  datasets?: GateDataset[];
  /** Starting weights. Default (0, 0). */
  w?: number[];
  /** Starting bias. Default 0. */
  b?: number;
  title?: string;
}

type Point = { x1: number; x2: number; label: 0 | 1 };

const DATA: Record<GateDataset, Point[]> = {
  and: [
    { x1: 0, x2: 0, label: 0 },
    { x1: 1, x2: 0, label: 0 },
    { x1: 0, x2: 1, label: 0 },
    { x1: 1, x2: 1, label: 1 },
  ],
  or: [
    { x1: 0, x2: 0, label: 0 },
    { x1: 1, x2: 0, label: 1 },
    { x1: 0, x2: 1, label: 1 },
    { x1: 1, x2: 1, label: 1 },
  ],
  xor: [
    { x1: 0, x2: 0, label: 0 },
    { x1: 1, x2: 0, label: 1 },
    { x1: 0, x2: 1, label: 1 },
    { x1: 1, x2: 1, label: 0 },
  ],
};

const NAMES: Record<GateDataset, string> = { and: "AND", or: "OR", xor: "XOR" };
const LR = 0.5; // perceptron learning rate: multiples of 0.5 keep the numbers readable
const LO = -0.5;
const HI = 1.5;

type Params = { w1: number; w2: number; b: number };

const predict = (p: Params, pt: Point): 0 | 1 => (p.w1 * pt.x1 + p.w2 * pt.x2 + p.b > 0 ? 1 : 0);
const round = (v: number) => Math.round(v * 1000) / 1000;

/** The perceptron rule on one point: move the line only if the point is misclassified. */
function perceptronUpdate(p: Params, pt: Point): Params {
  const err = pt.label - predict(p, pt);
  return { w1: round(p.w1 + LR * err * pt.x1), w2: round(p.w2 + LR * err * pt.x2), b: round(p.b + LR * err) };
}

/** "x₁ − 0.5x₂ + 1 > 0", with zero terms dropped. */
function ruleText(p: Params): string {
  const terms: [number, string][] = [
    [p.w1, "x₁"],
    [p.w2, "x₂"],
    [p.b, ""],
  ];
  let out = "";
  for (const [c, v] of terms) {
    if (c === 0) continue;
    const mag = Math.abs(c) === 1 && v ? v : `${fmt(Math.abs(c), 2)}${v}`;
    out += out ? ` ${c < 0 ? "−" : "+"} ${mag}` : `${c < 0 ? "−" : ""}${mag}`;
  }
  return `${out || "0"} > 0`;
}

/** The part of the square [LO, HI]² where f > 0 (Sutherland–Hodgman against one half-plane). */
function positiveRegion(p: Params): [number, number][] {
  const f = ([x1, x2]: [number, number]) => p.w1 * x1 + p.w2 * x2 + p.b;
  const square: [number, number][] = [
    [LO, LO],
    [HI, LO],
    [HI, HI],
    [LO, HI],
  ];
  const out: [number, number][] = [];
  for (let i = 0; i < square.length; i++) {
    const a = square[i];
    const c = square[(i + 1) % square.length];
    const fa = f(a);
    const fc = f(c);
    if (fa > 0) out.push(a);
    if (fa > 0 !== fc > 0) {
      const t = fa / (fa - fc);
      out.push([a[0] + t * (c[0] - a[0]), a[1] + t * (c[1] - a[1])]);
    }
  }
  return out;
}

export function DecisionBoundary({ dataset = "and", datasets = ["and", "or", "xor"], w = [0, 0], b = 0, title = "Decision boundary of one neuron" }: DecisionBoundaryProps) {
  const initial: Params = { w1: w[0] ?? 0, w2: w[1] ?? 0, b };
  const [ds, setDs] = useState<GateDataset>(dataset);
  const [p, setP] = useState<Params>(initial);
  const [epochs, setEpochs] = useState(0);
  // Index of the next point the perceptron rule will visit, and what the last visit did.
  const [cursor, setCursor] = useState(0);
  const [last, setLast] = useState<string | null>(null);

  const pts = DATA[ds];
  const correct = pts.filter((pt) => predict(p, pt) === pt.label).length;
  const solved = correct === pts.length;

  const S = 240;
  const pad = 26;
  const sx = scale(LO, HI, pad, S - 8);
  const sy = scale(LO, HI, S - pad, 8);
  const region = positiveRegion(p);
  const edges = region.filter((pt) => Math.abs(p.w1 * pt[0] + p.w2 * pt[1] + p.b) < 1e-9);

  const restart = () => {
    setEpochs(0);
    setCursor(0);
    setLast(null);
  };
  const reset = () => {
    setP(initial);
    restart();
  };
  const nextPoint = () => {
    const pt = pts[cursor];
    const yhat = predict(p, pt);
    setP(perceptronUpdate(p, pt));
    setLast(
      yhat === pt.label
        ? `Point (${pt.x1}, ${pt.x2}) is already right (target ${pt.label}): no change.`
        : `Point (${pt.x1}, ${pt.x2}) has target ${pt.label} but the neuron says ${yhat}. Update: w\u00a0←\u00a0w\u00a0${pt.label > yhat ? "+" : "−"}\u00a00.5·(${pt.x1},\u00a0${pt.x2}), b\u00a0←\u00a0b\u00a0${pt.label > yhat ? "+" : "−"}\u00a00.5.`,
    );
    if (cursor === pts.length - 1) setEpochs((e) => e + 1);
    setCursor((cursor + 1) % pts.length);
  };
  const finishEpoch = () => {
    let q = p;
    for (let i = cursor; i < pts.length; i++) q = perceptronUpdate(q, pts[i]);
    setP(q);
    setEpochs((e) => e + 1);
    setCursor(0);
    setLast(null);
  };

  return (
    <WidgetFrame
      title={title}
      hint="Filled dots must land in the shaded half, hollow dots outside it. Tune the weights, or let the perceptron rule do it, one point at a time or a whole epoch."
      footer={
        <>
          {datasets.length > 1 ? (
            <Segmented
              label="Dataset"
              options={datasets.map((d) => ({ value: d, label: NAMES[d] }))}
              value={ds}
              onChange={(d) => {
                setDs(d);
                restart();
              }}
            />
          ) : null}
          <div className="ml-auto flex gap-1">
            <Button onClick={nextPoint}>Next point</Button>
            <Button variant="primary" onClick={finishEpoch}>
              {cursor === 0 ? "Train one epoch" : "Finish epoch"}
            </Button>
            <Button onClick={reset}>Reset</Button>
          </div>
        </>
      }
    >
      <div className="grid items-start gap-4 @lg:grid-cols-[minmax(0,15rem)_1fr]">
        <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[15rem]" role="img" aria-label={`${NAMES[ds]} points and the neuron's decision boundary; ${correct} of ${pts.length} classified correctly`}>
          <rect x={sx(LO)} y={sy(HI)} width={sx(HI) - sx(LO)} height={sy(LO) - sy(HI)} className="fill-subtle stroke-border" />
          {region.length > 2 ? (
            <polygon points={region.map(([a, c]) => `${sx(a)},${sy(c)}`).join(" ")} className="fill-accent/15" />
          ) : null}
          {edges.length === 2 ? (
            <line x1={sx(edges[0][0])} y1={sy(edges[0][1])} x2={sx(edges[1][0])} y2={sy(edges[1][1])} className="stroke-accent" strokeWidth="2.2" />
          ) : null}
          {[0, 1].map((t) => (
            <g key={t}>
              <text x={sx(t)} y={S - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                {t}
              </text>
              <text x={pad - 9} y={sy(t) + 4} textAnchor="middle" className="fill-muted-foreground text-[11px]">
                {t}
              </text>
            </g>
          ))}
          <text x={S - 10} y={S - 8} textAnchor="end" className="fill-muted-foreground text-[11px] italic">
            x₁
          </text>
          <text x={pad - 9} y={18} textAnchor="middle" className="fill-muted-foreground text-[11px] italic">
            x₂
          </text>
          {pts.map((pt, i) => {
            const ok = predict(p, pt) === pt.label;
            return (
              <g key={`${pt.x1}${pt.x2}`}>
                {i === cursor && (cursor > 0 || last !== null) ? (
                  <circle cx={sx(pt.x1)} cy={sy(pt.x2)} r="19" className="fill-none stroke-accent" strokeWidth="1.5" />
                ) : null}
                {!ok ? <circle cx={sx(pt.x1)} cy={sy(pt.x2)} r="14" className="fill-none stroke-wrong" strokeWidth="1.8" strokeDasharray="3 2.5" /> : null}
                <circle
                  cx={sx(pt.x1)}
                  cy={sy(pt.x2)}
                  r="8"
                  className={pt.label === 1 ? "fill-accent stroke-accent" : "fill-background stroke-foreground"}
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>

        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-subtle px-3 py-2.5">
            <Stat label="Correct" value={`${correct} / ${pts.length}`} tone={solved ? "correct" : undefined} />
            <Stat label="Epochs" value={cursor ? `${epochs} + ${cursor}/4` : epochs} />
            <Stat label="Fires when" value={<span className="text-[13px] font-medium">{ruleText(p)}</span>} />
          </div>
          <div className={cx("rounded-lg border px-3 py-2 text-[13px]", solved ? "border-correct/30 bg-correct-soft" : "bg-background")} aria-live="polite">
            {last ? <div className="mb-1 font-medium">{last}</div> : null}
            {solved
              ? `This line separates ${NAMES[ds]}: one neuron is enough.`
              : ds === "xor" && epochs >= 3
                ? "Still wrong after several epochs. No straight line puts (1,0) and (0,1) on one side and (0,0), (1,1) on the other, so the perceptron never settles. XOR needs a hidden layer."
                : ds === "xor"
                  ? "Try to separate XOR by hand, then train a few epochs."
                  : "Misclassified points are circled. Adjust the weights or train an epoch."}
          </div>
          <div className="grid grid-cols-3 gap-x-4">
            <Slider label="w₁" value={p.w1} min={-3} max={3} step={0.1} onChange={(v) => setP({ ...p, w1: v })} format={(v) => fmt(v, 2)} />
            <Slider label="w₂" value={p.w2} min={-3} max={3} step={0.1} onChange={(v) => setP({ ...p, w2: v })} format={(v) => fmt(v, 2)} />
            <Slider label="b" value={p.b} min={-3} max={3} step={0.1} onChange={(v) => setP({ ...p, b: v })} format={(v) => fmt(v, 2)} />
          </div>
        </div>
      </div>
    </WidgetFrame>
  );
}
