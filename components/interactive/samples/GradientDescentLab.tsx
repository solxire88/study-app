"use client";
// EXTENSION ZONE widget (sample module): gradient descent on a one-weight model ŷ = w·x with squared loss
// L(w) = (w·x − y)². Step through the updates, change the learning rate, and watch it converge, oscillate or diverge.
//
// Usage in MDX:
//   <GradientDescentLab />
//   <GradientDescentLab x={2} y={4} w0={1} lr={0.1} />
import { useEffect, useMemo, useState } from "react";
import { Button, Slider, Stat } from "../lib/Controls";
import { TexPanel } from "../lib/TexPanel";
import { WidgetFrame } from "../lib/WidgetFrame";
import { clamp, cx, fmt, linspace, scale, tex, texP } from "../lib/math";

export interface GradientDescentLabProps {
  /** Training input. Default 2. */
  x?: number;
  /** Target. Default 4. */
  y?: number;
  /** Starting weight. Default 1. */
  w0?: number;
  /** Starting learning rate η. Default 0.1. */
  lr?: number;
  title?: string;
}

const MAX_STEPS = 30;

export function GradientDescentLab({ x = 2, y = 4, w0 = 1, lr = 0.1, title = "Gradient descent, one weight" }: GradientDescentLabProps) {
  const [eta, setEta] = useState(lr);
  const [k, setK] = useState(0);
  const [running, setRunning] = useState(false);

  const loss = (w: number) => (w * x - y) ** 2;
  const grad = (w: number) => 2 * x * (w * x - y);
  const wStar = y / x;

  // The whole path follows from (η, k), so moving the η slider redraws it live.
  const path = useMemo(() => {
    const ws = [w0];
    for (let i = 0; i < MAX_STEPS; i++) ws.push(ws[i] - eta * 2 * x * (ws[i] * x - y));
    return ws;
  }, [eta, w0, x, y]);

  const shown = path.slice(0, k + 1);
  const w = path[k];
  const L = loss(w);
  const exploded = !Number.isFinite(L) || Math.abs(w - wStar) > 1e6;

  useEffect(() => {
    if (!running) return;
    if (k >= MAX_STEPS || exploded || L < 1e-10) {
      setRunning(false);
      return;
    }
    const id = setTimeout(() => setK((v) => v + 1), 380);
    return () => clearTimeout(id);
  }, [running, k, exploded, L]);

  // Each step multiplies the distance to w* by r = 1 − 2ηx².
  const r = 1 - 2 * eta * x * x;
  const etaExact = 1 / (2 * x * x);
  const regime =
    Math.abs(r) < 1e-9
      ? { text: `η = ${fmt(etaExact)} is exactly right: one step lands on w* = ${fmt(wStar)}.`, tone: "correct" as const }
      : r > 0
        ? { text: `Each step closes ${fmt((1 - r) * 100, 1)}% of the gap to w*. Steady, monotone descent.`, tone: "correct" as const }
        : r > -1
          ? { text: "Too big a step: w jumps over the minimum and back, but the jumps shrink. It still converges.", tone: undefined }
          : Math.abs(r + 1) < 1e-9
            ? { text: "On the edge: w bounces between the same two points forever.", tone: "wrong" as const }
            : { text: `η above ${fmt(1 / (x * x))}: every jump overshoots by more than the last. The loss blows up.`, tone: "wrong" as const };

  // Plot window: centred on w*, wide enough for the start point; diverging points are clipped.
  const half = Math.max(Math.abs(w0 - wStar) * 1.6, 1);
  const lo = wStar - half;
  const hi = wStar + half;
  const Lmax = Math.max(loss(lo), loss(hi));
  const W = 360;
  const H = 190;
  const sx = scale(lo, hi, 30, W - 12);
  const sy = scale(0, Lmax, H - 26, 12);
  const curve = linspace(lo, hi, 80)
    .map((v, i) => `${i ? "L" : "M"}${sx(v).toFixed(1)},${sy(loss(v)).toFixed(1)}`)
    .join("");
  const inView = (v: number) => v >= lo && v <= hi;

  const prev = path[Math.max(k - 1, 0)];
  const g = grad(prev);
  const rows =
    k === 0
      ? [[`w_0 = ${tex(w0)}`, `L(w_0) = (${tex(w0)}\\cdot${texP(x)} - ${texP(y)})^2 = ${tex(loss(w0))}`]]
      : [
          `L'(w_{${k - 1}}) = 2x\\,(w_{${k - 1}}\\,x - y) = ${tex(g)}`,
          `w_{${k}} = w_{${k - 1}} - \\eta\\, L'(w_{${k - 1}}) = ${tex(prev)} - ${tex(eta)} \\cdot ${texP(g)} = ${tex(w)}`,
        ];

  const reset = () => {
    setRunning(false);
    setK(0);
    setEta(lr);
  };
  const done = k >= MAX_STEPS || exploded;

  return (
    <WidgetFrame
      title={title}
      hint={
        <>
          Model ŷ = w·x with x = {fmt(x)}, target y = {fmt(y)}. Loss L(w) = (wx − y)², gradient L′(w) = 2x(wx − y).
        </>
      }
      footer={
        <>
          <Button variant="primary" onClick={() => setK((v) => v + 1)} disabled={done || running}>
            Step
          </Button>
          <Button onClick={() => setRunning((v) => !v)} disabled={done}>
            {running ? "Pause" : "Run"}
          </Button>
          <Button onClick={reset} disabled={k === 0 && eta === lr}>
            Reset
          </Button>
          <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
            Step {k} of {MAX_STEPS}
          </span>
        </>
      }
    >
      <div className="grid gap-4 @xl:grid-cols-[1.25fr_1fr]">
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[26rem]" role="img" aria-label={`Loss curve with ${k} gradient steps from w = ${fmt(w0)}; current w = ${fmt(w)}`}>
          <line x1={30} x2={W - 12} y1={H - 26} y2={H - 26} className="stroke-border" />
          <path d={curve} className="fill-none stroke-muted-foreground" strokeWidth="1.6" />
          <line x1={sx(wStar)} x2={sx(wStar)} y1={H - 26} y2={H - 21} className="stroke-muted-foreground" />
          <text x={sx(wStar)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            w* = {fmt(wStar)}
          </text>
          {shown.slice(1).map((v, i) => {
            const a = shown[i];
            if (!inView(a) || !inView(v)) return null;
            return (
              <line
                key={i}
                x1={sx(a)}
                y1={sy(loss(a))}
                x2={sx(v)}
                y2={sy(loss(v))}
                className="stroke-accent"
                strokeWidth="1.4"
                strokeDasharray="4 3"
                opacity={0.35 + (0.65 * (i + 1)) / shown.length}
              />
            );
          })}
          {shown.map((v, i) =>
            inView(v) ? (
              <circle
                key={i}
                cx={sx(v)}
                cy={sy(clamp(loss(v), 0, Lmax))}
                r={i === k ? 5.5 : 3}
                className={i === k ? "fill-accent stroke-background" : "fill-accent/40"}
                strokeWidth="2"
              />
            ) : null,
          )}
          {!inView(w) ? (
            <text x={W / 2} y={22} textAnchor="middle" className="fill-wrong text-[12px] font-semibold">
              w = {fmt(w)} is off the chart
            </text>
          ) : null}
        </svg>

        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-subtle px-3 py-2.5">
            <Stat label="w" value={fmt(w)} tone="accent" />
            <Stat label="Loss" value={fmt(L, 4)} tone={L < 1e-6 ? "correct" : exploded ? "wrong" : undefined} />
            <Stat label="L′(w)" value={fmt(grad(w))} />
          </div>
          <Slider label="Learning rate η" value={eta} min={0.01} max={0.3} step={0.005} onChange={(v) => setEta(v)} format={(v) => fmt(v, 3)} />
          <div
            aria-live="polite"
            className={cx(
              "rounded-lg border px-3 py-2 text-[13px]",
              regime.tone === "correct" && "border-correct/30 bg-correct-soft",
              regime.tone === "wrong" && "border-wrong/30 bg-wrong-soft",
            )}
          >
            {regime.text}
          </div>
        </div>
      </div>
      <TexPanel className="mt-3" rows={rows} />
    </WidgetFrame>
  );
}
