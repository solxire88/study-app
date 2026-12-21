"use client";
// EXTENSION ZONE widget (sample module): gradient descent on the loss surface of ŷ = w·x + b, drawn as contour
// lines over the (w, b) plane. Each step shows its numbers; click the plot to start from somewhere else.
//
// Usage in MDX:
//   <LossContour />
//   <LossContour samples={[{ x: 2, y: 3 }]} w0={0.5} b0={0} lr={0.1} />
//   <LossContour samples={[{ x: 1, y: 2 }, { x: 3, y: 4 }]} wRange={[-1, 3]} bRange={[-2, 4]} />
import { useEffect, useMemo, useState } from "react";
import { Button, Slider, Stat } from "../lib/Controls";
import { TexPanel } from "../lib/TexPanel";
import { WidgetFrame } from "../lib/WidgetFrame";
import { clamp, fmt, scale, tex, texP } from "../lib/math";

export interface LossSample {
  x: number;
  y: number;
}

export interface LossContourProps {
  /** Training set. Default one sample, (x, y) = (2, 3). */
  samples?: LossSample[];
  /** Starting weight. Default 0.5. */
  w0?: number;
  /** Starting bias. Default 0. */
  b0?: number;
  /** Starting learning rate η. Default 0.1. */
  lr?: number;
  /** Visible w interval. Default [-0.5, 2.5]. */
  wRange?: [number, number];
  /** Visible b interval. Default [-1.5, 1.5]. */
  bRange?: [number, number];
  title?: string;
}

const MAX_STEPS = 40;
const GRID = 48;
const LEVELS = [0.004, 0.015, 0.04, 0.09, 0.17, 0.3, 0.48, 0.72];
// Module-level defaults keep prop references stable, so the memoised contours are not redrawn on every render.
const DEFAULT_SAMPLES: LossSample[] = [{ x: 2, y: 3 }];
const DEFAULT_W: [number, number] = [-0.5, 2.5];
const DEFAULT_B: [number, number] = [-1.5, 1.5];
const W = 340;
const H = 260;
const P = { l: 34, r: 10, t: 20, b: 30 };

type Pt = { w: number; b: number };
type Seg = [number, number, number, number];

/** Marching squares on a GRID×GRID sample of f: line segments (in grid units) where f = level. */
function contour(values: number[][], level: number): Seg[] {
  const segs: Seg[] = [];
  const lerp = (a: number, c: number) => (level - a) / (c - a);
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const v0 = values[j][i]; // (i, j)
      const v1 = values[j][i + 1]; // (i+1, j)
      const v2 = values[j + 1][i + 1]; // (i+1, j+1)
      const v3 = values[j + 1][i]; // (i, j+1)
      const pts: [number, number][] = [];
      if (v0 < level !== v1 < level) pts.push([i + lerp(v0, v1), j]);
      if (v1 < level !== v2 < level) pts.push([i + 1, j + lerp(v1, v2)]);
      if (v3 < level !== v2 < level) pts.push([i + lerp(v3, v2), j + 1]);
      if (v0 < level !== v3 < level) pts.push([i, j + lerp(v0, v3)]);
      if (pts.length === 2) segs.push([...pts[0], ...pts[1]]);
      else if (pts.length === 4) {
        segs.push([...pts[0], ...pts[1]]);
        segs.push([...pts[2], ...pts[3]]);
      }
    }
  }
  return segs;
}

export function LossContour({
  samples = DEFAULT_SAMPLES,
  w0 = 0.5,
  b0 = 0,
  lr = 0.1,
  wRange = DEFAULT_W,
  bRange = DEFAULT_B,
  title = "Loss surface and gradient descent",
}: LossContourProps) {
  const [eta, setEta] = useState(lr);
  const [start, setStart] = useState<Pt>({ w: w0, b: b0 });
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);

  const n = samples.length;
  const loss = (p: Pt) => samples.reduce((s, d) => s + (p.w * d.x + p.b - d.y) ** 2, 0) / n;
  const grads = (p: Pt) => {
    let gw = 0;
    let gb = 0;
    for (const d of samples) {
      const e = p.w * d.x + p.b - d.y;
      gw += (2 / n) * e * d.x;
      gb += (2 / n) * e;
    }
    return { gw, gb };
  };

  const path = useMemo(() => {
    const ps: Pt[] = [start];
    for (let i = 0; i < MAX_STEPS; i++) {
      const p = ps[i];
      let gw = 0;
      let gb = 0;
      for (const d of samples) {
        const e = p.w * d.x + p.b - d.y;
        gw += (2 / samples.length) * e * d.x;
        gb += (2 / samples.length) * e;
      }
      ps.push({ w: p.w - eta * gw, b: p.b - eta * gb });
    }
    return ps;
  }, [start, eta, samples]);

  const sx = scale(wRange[0], wRange[1], P.l, W - P.r);
  const sy = scale(bRange[0], bRange[1], H - P.b, P.t);

  const lines = useMemo(() => {
    const vals: number[][] = [];
    for (let j = 0; j <= GRID; j++) {
      const row: number[] = [];
      const b = bRange[0] + ((bRange[1] - bRange[0]) * j) / GRID;
      for (let i = 0; i <= GRID; i++) {
        const w = wRange[0] + ((wRange[1] - wRange[0]) * i) / GRID;
        row.push(samples.reduce((s, d) => s + (w * d.x + b - d.y) ** 2, 0) / samples.length);
      }
      vals.push(row);
    }
    const max = Math.max(...vals.flat());
    const gx = scale(0, GRID, P.l, W - P.r);
    const gy = scale(0, GRID, H - P.b, P.t);
    return LEVELS.map((t) =>
      contour(vals, t * max)
        .map(([x1, y1, x2, y2]) => `M${gx(x1).toFixed(1)},${gy(y1).toFixed(1)}L${gx(x2).toFixed(1)},${gy(y2).toFixed(1)}`)
        .join(""),
    );
  }, [samples, wRange, bRange]);

  const p = path[k];
  const L = loss(p);
  const exploded = !Number.isFinite(L) || L > 1e9;
  const inView = (q: Pt) => q.w >= wRange[0] && q.w <= wRange[1] && q.b >= bRange[0] && q.b <= bRange[1];

  useEffect(() => {
    if (!running) return;
    if (k >= MAX_STEPS || exploded || L < 1e-10) {
      setRunning(false);
      return;
    }
    const id = setTimeout(() => setK((v) => v + 1), 360);
    return () => clearTimeout(id);
  }, [running, k, exploded, L]);

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const w = wRange[0] + ((pt.x - P.l) / (W - P.l - P.r)) * (wRange[1] - wRange[0]);
    const b = bRange[0] + ((H - P.b - pt.y) / (H - P.t - P.b)) * (bRange[1] - bRange[0]);
    setRunning(false);
    setK(0);
    setStart({ w: Math.round(clamp(w, wRange[0], wRange[1]) * 20) / 20, b: Math.round(clamp(b, bRange[0], bRange[1]) * 20) / 20 });
  };

  // The worked numbers for the step that produced the current point.
  const prev = path[Math.max(k - 1, 0)];
  const g = grads(prev);
  let rows: (string | string[])[];
  if (k === 0) {
    rows = [[`(w_0, b_0) = (${tex(start.w)}, ${tex(start.b)})`, `L = ${tex(loss(start), 4)}`]];
  } else if (n === 1) {
    const d = samples[0];
    const yhat = prev.w * d.x + prev.b;
    rows = [
      [`\\hat y = ${tex(prev.w)}\\cdot${texP(d.x)} + ${texP(prev.b)} = ${tex(yhat)}`, `\\hat y - y = ${tex(yhat - d.y)}`],
      [`\\tfrac{\\partial L}{\\partial w} = 2(\\hat y - y)\\,x = ${tex(g.gw)}`, `\\tfrac{\\partial L}{\\partial b} = 2(\\hat y - y) = ${tex(g.gb)}`],
      [`w = ${tex(prev.w)} - ${tex(eta)}\\cdot${texP(g.gw)} = ${tex(p.w)}`, `b = ${tex(prev.b)} - ${tex(eta)}\\cdot${texP(g.gb)} = ${tex(p.b)}`],
    ];
  } else {
    rows = [
      [
        `\\tfrac{\\partial L}{\\partial w} = \\tfrac{2}{${n}}\\textstyle\\sum_i (\\hat y_i - y_i)\\,x_i = ${tex(g.gw)}`,
        `\\tfrac{\\partial L}{\\partial b} = \\tfrac{2}{${n}}\\textstyle\\sum_i (\\hat y_i - y_i) = ${tex(g.gb)}`,
      ],
      [`w = ${tex(prev.w)} - ${tex(eta)}\\cdot${texP(g.gw)} = ${tex(p.w)}`, `b = ${tex(prev.b)} - ${tex(eta)}\\cdot${texP(g.gb)} = ${tex(p.b)}`],
    ];
  }

  const changed = k !== 0 || eta !== lr || start.w !== w0 || start.b !== b0;
  const reset = () => {
    setRunning(false);
    setK(0);
    setEta(lr);
    setStart({ w: w0, b: b0 });
  };
  const data = samples.map((d) => `(${fmt(d.x)}, ${fmt(d.y)})`).join(", ");

  return (
    <WidgetFrame
      title={title}
      hint={
        <>
          ŷ = w·x + b, mean squared loss on {n === 1 ? "the sample" : "the samples"} {data}. Lines join points of equal loss. Tap the plot to start somewhere else.
        </>
      }
      footer={
        <>
          <Button variant="primary" onClick={() => setK((v) => v + 1)} disabled={running || k >= MAX_STEPS || exploded}>
            Step
          </Button>
          <Button onClick={() => setRunning((v) => !v)} disabled={k >= MAX_STEPS || exploded}>
            {running ? "Pause" : "Run"}
          </Button>
          <Button onClick={reset} disabled={!changed}>
            Reset
          </Button>
          <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
            Step {k} of {MAX_STEPS}
          </span>
        </>
      }
    >
      <div className="grid gap-4 @xl:grid-cols-[1.2fr_1fr]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="mx-auto h-auto w-full max-w-[24rem] cursor-crosshair touch-manipulation select-none"
          role="img"
          aria-label={`Contour plot of the loss over w and b; ${k} steps from (${fmt(start.w)}, ${fmt(start.b)}), now at (${fmt(p.w)}, ${fmt(p.b)})`}
          onPointerDown={pick}
        >
          <rect x={P.l} y={P.t} width={W - P.l - P.r} height={H - P.t - P.b} className="fill-subtle stroke-border" />
          {lines.map((d, i) => (
            <path key={i} d={d} className="fill-none stroke-accent" strokeWidth={i === 0 ? 1.6 : 1} opacity={0.85 - i * 0.08} />
          ))}
          {[wRange[0], (wRange[0] + wRange[1]) / 2, wRange[1]].map((v) => (
            <text key={`w${v}`} x={sx(v)} y={H - P.b + 14} textAnchor="middle" className="fill-muted-foreground text-[10.5px]">
              {fmt(v, 2)}
            </text>
          ))}
          {[bRange[0], (bRange[0] + bRange[1]) / 2, bRange[1]].map((v) => (
            <text key={`b${v}`} x={P.l - 5} y={sy(v) + 3.5} textAnchor="end" className="fill-muted-foreground text-[10.5px]">
              {fmt(v, 2)}
            </text>
          ))}
          <text x={W - P.r} y={H - 4} textAnchor="end" className="fill-muted-foreground text-[11px] italic">
            w
          </text>
          <text x={P.l - 5} y={11} textAnchor="end" className="fill-muted-foreground text-[11px] italic">
            b
          </text>
          {path.slice(1, k + 1).map((q, i) => {
            const a = path[i];
            if (!inView(a) || !inView(q)) return null;
            return <line key={i} x1={sx(a.w)} y1={sy(a.b)} x2={sx(q.w)} y2={sy(q.b)} className="stroke-foreground" strokeWidth="1.5" />;
          })}
          {path.slice(0, k + 1).map((q, i) =>
            inView(q) ? (
              <circle key={i} cx={sx(q.w)} cy={sy(q.b)} r={i === k ? 5.5 : 2.6} className={i === k ? "fill-foreground stroke-background" : "fill-foreground/60"} strokeWidth="2" />
            ) : null,
          )}
          {!inView(p) ? (
            <text x={(W + P.l) / 2} y={P.t + 18} textAnchor="middle" className="fill-wrong text-[12px] font-semibold">
              Off the chart
            </text>
          ) : null}
        </svg>

        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-subtle px-3 py-2.5">
            <Stat label="w" value={fmt(p.w)} />
            <Stat label="b" value={fmt(p.b)} />
            <Stat label="Loss" value={fmt(L, 4)} tone={L < 1e-6 ? "correct" : exploded ? "wrong" : "accent"} />
          </div>
          <Slider label="Learning rate η" value={eta} min={0.01} max={0.3} step={0.005} onChange={(v) => setEta(v)} format={(v) => fmt(v, 3)} />
          <div aria-live="polite" className="text-[13px] text-muted-foreground">
            {L < 1e-6 && k > 0
              ? `Loss is zero after ${k} step${k === 1 ? "" : "s"}.`
              : exploded || !inView(p)
                ? "The steps grow instead of shrinking: η is too large for this surface."
                : n === 1
                  ? "With one sample, every point on the line wx + b = y has zero loss: the valley is a whole line, not a single point."
                  : "Each step moves against the gradient: straight downhill, across the contour lines."}
          </div>
        </div>
      </div>
      <TexPanel className="mt-3" rows={rows} />
    </WidgetFrame>
  );
}
