"use client";
// EXTENSION ZONE widget (sample module): one neuron, live. Move the inputs, weights and bias; the diagram,
// the worked computation and the point on the activation curve follow.
//
// Usage in MDX:
//   <NeuronPlayground />
//   <NeuronPlayground x={[1, 2]} w={[0.5, -0.25]} b={0.5} activation="sigmoid" title="Exercise 1, live" />
import { useState } from "react";
import { Button, Segmented, Slider } from "../lib/Controls";
import { TexPanel } from "../lib/TexPanel";
import { WidgetFrame } from "../lib/WidgetFrame";
import { clamp, cx, fmt, linspace, scale, sigmoid, tex, texP } from "../lib/math";

export type NeuronActivation = "sigmoid" | "tanh" | "relu";

export interface NeuronPlaygroundProps {
  /** Starting inputs (x1, x2). Default (1, 2). */
  x?: number[];
  /** Starting weights (w1, w2). Default (0.5, -0.25). */
  w?: number[];
  /** Starting bias. Default 0.5. */
  b?: number;
  /** Starting activation. Default "sigmoid". */
  activation?: NeuronActivation;
  title?: string;
}

const ACTIVATIONS: Record<NeuronActivation, { f: (z: number) => number; label: string; yDomain: [number, number]; yTicks: number[] }> = {
  sigmoid: { f: sigmoid, label: "σ", yDomain: [-0.12, 1.12], yTicks: [0, 0.5, 1] },
  tanh: { f: Math.tanh, label: "tanh", yDomain: [-1.15, 1.15], yTicks: [-1, 0, 1] },
  relu: { f: (z) => Math.max(0, z), label: "ReLU", yDomain: [-0.7, 6.6], yTicks: [0, 3, 6] },
};

const OPTIONS = [
  { value: "sigmoid", label: "Sigmoid" },
  { value: "tanh", label: "tanh" },
  { value: "relu", label: "ReLU" },
] as const;

function activationTex(act: NeuronActivation, z: number, y: number): string {
  if (act === "sigmoid") return `y = \\sigma(${tex(z)}) = \\frac{1}{1 + e^{${tex(-z)}}} = ${tex(y)}`;
  if (act === "tanh") return `y = \\tanh(${tex(z)}) = ${tex(y)}`;
  return `y = \\max(0,\\ ${tex(z)}) = ${tex(y)}`;
}

export function NeuronPlayground({ x = [1, 2], w = [0.5, -0.25], b = 0.5, activation = "sigmoid", title = "Neuron playground" }: NeuronPlaygroundProps) {
  const initial = { x1: x[0] ?? 1, x2: x[1] ?? 2, w1: w[0] ?? 0.5, w2: w[1] ?? -0.25, b, act: activation };
  const [s, setS] = useState(initial);
  const set = (patch: Partial<typeof s>) => setS((prev) => ({ ...prev, ...patch }));

  const z = s.w1 * s.x1 + s.w2 * s.x2 + s.b;
  const A = ACTIVATIONS[s.act];
  const y = A.f(z);
  const changed = JSON.stringify(s) !== JSON.stringify(initial);

  return (
    <WidgetFrame
      title={title}
      hint="Drag the sliders. Dashed edges are negative weights; thicker edges matter more."
      footer={
        <>
          <Segmented label="Activation function" options={OPTIONS} value={s.act} onChange={(act) => set({ act })} />
          <Button className="ml-auto" onClick={() => setS(initial)} disabled={!changed}>
            Reset
          </Button>
        </>
      }
    >
      <div className="grid items-center gap-4 @xl:grid-cols-[1.2fr_1fr]">
        <NeuronDiagram {...s} z={z} y={y} actLabel={A.label} />
        <ActivationPlot act={s.act} z={z} />
      </div>
      {/* Full width: the worked sum is the longest line in the widget. */}
      <TexPanel
        className="mt-3"
        rows={[
          `z = w_1x_1 + w_2x_2 + b = ${texP(s.w1)} \\cdot ${texP(s.x1)} + ${texP(s.w2)} \\cdot ${texP(s.x2)} + ${texP(s.b)} = ${tex(z)}`,
          activationTex(s.act, z, y),
        ]}
      />

      <div className="mt-3 grid grid-cols-2 gap-x-5 @xl:grid-cols-5">
        <Slider label={<>x₁</>} value={s.x1} min={-3} max={3} step={0.1} onChange={(x1) => set({ x1 })} format={(v) => fmt(v, 2)} />
        <Slider label={<>x₂</>} value={s.x2} min={-3} max={3} step={0.1} onChange={(x2) => set({ x2 })} format={(v) => fmt(v, 2)} />
        <Slider label={<>w₁</>} value={s.w1} min={-2} max={2} step={0.05} onChange={(w1) => set({ w1 })} format={(v) => fmt(v, 2)} />
        <Slider label={<>w₂</>} value={s.w2} min={-2} max={2} step={0.05} onChange={(w2) => set({ w2 })} format={(v) => fmt(v, 2)} />
        <Slider label="bias b" value={s.b} min={-3} max={3} step={0.1} onChange={(b) => set({ b })} format={(v) => fmt(v, 2)} />
      </div>
    </WidgetFrame>
  );
}

function NeuronDiagram({ x1, x2, w1, w2, b, z, y, actLabel }: { x1: number; x2: number; w1: number; w2: number; b: number; z: number; y: number; actLabel: string }) {
  const edge = (wv: number) => ({
    strokeWidth: 1 + Math.min(Math.abs(wv), 2) * 1.6,
    strokeDasharray: wv < 0 ? "5 4" : undefined,
    className: wv < 0 ? "stroke-muted-foreground" : "stroke-accent",
  });
  return (
    <svg viewBox="0 0 380 150" className="mx-auto h-auto w-full max-w-[26rem]" role="img" aria-label={`Neuron: inputs ${fmt(x1)} and ${fmt(x2)}, weights ${fmt(w1)} and ${fmt(w2)}, bias ${fmt(b)}, output ${fmt(y)}`}>
      <line x1="48" y1="38" x2="171" y2="68" {...edge(w1)} />
      <line x1="48" y1="112" x2="171" y2="82" {...edge(w2)} />
      <text x="104" y="38" className="fill-foreground text-[12px] font-semibold" textAnchor="middle">
        w₁ = {fmt(w1, 2)}
      </text>
      <text x="104" y="124" className="fill-foreground text-[12px] font-semibold" textAnchor="middle">
        w₂ = {fmt(w2, 2)}
      </text>

      {[
        { cy: 38, v: x1, n: "x₁" },
        { cy: 112, v: x2, n: "x₂" },
      ].map((inp) => (
        <g key={inp.n}>
          <circle cx="30" cy={inp.cy} r="19" className="fill-background stroke-border" strokeWidth="1.5" />
          <text x="30" y={inp.cy - 3} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            {inp.n}
          </text>
          <text x="30" y={inp.cy + 11} textAnchor="middle" className="fill-foreground text-[12.5px] font-semibold">
            {fmt(inp.v, 2)}
          </text>
        </g>
      ))}

      {/* bias */}
      <line x1="192" y1="140" x2="192" y2="99" className="stroke-border" strokeWidth="1.5" />
      <text x="200" y="138" className="fill-muted-foreground text-[11px]">
        b = {fmt(b, 2)}
      </text>

      {/* sum */}
      <circle cx="192" cy="75" r="22" className="fill-accent-soft stroke-accent" strokeWidth="1.5" />
      <text x="192" y="81" textAnchor="middle" className="fill-accent text-[17px] font-semibold">
        Σ
      </text>
      <text x="192" y="44" textAnchor="middle" className="fill-foreground text-[11.5px] font-semibold">
        z = {fmt(z)}
      </text>

      {/* activation */}
      <line x1="214" y1="75" x2="238" y2="75" className="stroke-border" strokeWidth="1.5" />
      <rect x="238" y="57" width="54" height="36" rx="8" className="fill-background stroke-accent" strokeWidth="1.5" />
      <text x="265" y="80" textAnchor="middle" className="fill-accent text-[13px] font-semibold">
        {actLabel}
      </text>

      {/* output */}
      <line x1="292" y1="75" x2="318" y2="75" className="stroke-border" strokeWidth="1.5" />
      <path d="M318 70 L326 75 L318 80 Z" className="fill-border" />
      <text x="378" y="68" textAnchor="end" className="fill-muted-foreground text-[10px]">
        output
      </text>
      <text x="378" y="85" textAnchor="end" className="fill-foreground text-[14px] font-semibold">
        y = {fmt(y)}
      </text>
    </svg>
  );
}

function ActivationPlot({ act, z }: { act: NeuronActivation; z: number }) {
  const A = ACTIVATIONS[act];
  const W = 280;
  const H = 180;
  const m = { l: 30, r: 10, t: 12, b: 24 };
  const sx = scale(-6, 6, m.l, W - m.r);
  const sy = scale(A.yDomain[0], A.yDomain[1], H - m.b, m.t);
  const path = linspace(-6, 6, 145)
    .map((v, i) => `${i ? "L" : "M"}${sx(v).toFixed(2)},${sy(clamp(A.f(v), A.yDomain[0], A.yDomain[1])).toFixed(2)}`)
    .join("");
  const zc = clamp(z, -6, 6);
  const yc = clamp(A.f(z), A.yDomain[0], A.yDomain[1]);
  const off = z !== zc;

  return (
    <figure className="m-0 min-w-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[22rem]" role="img" aria-label={`${act} curve with the current point at z = ${fmt(z)}`}>
        {A.yTicks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} className="stroke-border" strokeWidth={t === 0 ? 1.2 : 0.8} strokeDasharray={t === 0 ? undefined : "2 3"} />
            <text x={m.l - 6} y={sy(t) + 3.5} textAnchor="end" className="fill-muted-foreground text-[10px]">
              {fmt(t)}
            </text>
          </g>
        ))}
        {[-6, -3, 0, 3, 6].map((t) => (
          <text key={t} x={sx(t)} y={H - 8} textAnchor="middle" className="fill-muted-foreground text-[10px]">
            {fmt(t)}
          </text>
        ))}
        <line x1={sx(0)} x2={sx(0)} y1={m.t} y2={H - m.b} className="stroke-border" strokeWidth="1.2" />
        <path d={path} className="fill-none stroke-accent" strokeWidth="2.2" strokeLinejoin="round" />
        <line x1={sx(zc)} x2={sx(zc)} y1={sy(yc)} y2={sy(0)} className="stroke-muted-foreground" strokeDasharray="3 3" />
        <circle cx={sx(zc)} cy={sy(yc)} r="5.5" className={cx("stroke-background", off ? "fill-muted-foreground" : "fill-accent")} strokeWidth="2" />
        <text x={W - m.r} y={m.t + 2} textAnchor="end" className="fill-muted-foreground text-[10px]">
          {off ? `z = ${fmt(z)} (off the chart)` : "y as a function of z"}
        </text>
      </svg>
    </figure>
  );
}
