"use client";
// EXTENSION ZONE widget (sample module): backpropagation on the computational graph of one sigmoid neuron with
// squared loss, L = (σ(w·x + b) − y)². Walk the forward pass node by node, then the backward pass, then one update.
//
// Usage in MDX:
//   <BackpropGraph />
//   <BackpropGraph x={2} w={0.5} b={-0.5} y={1} lr={0.5} />
import { useState } from "react";
import { Button, Slider, Stat } from "../lib/Controls";
import { TexPanel } from "../lib/TexPanel";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx, fmt, sigmoid, tex, texP } from "../lib/math";

export interface BackpropGraphProps {
  /** Input. Default 2. */
  x?: number;
  /** Weight. Default 0.5. */
  w?: number;
  /** Bias. Default −0.5. */
  b?: number;
  /** Target. Default 1. */
  y?: number;
  /** Learning rate for the final update step. Default 0.5. */
  lr?: number;
  title?: string;
}

type NodeId = "x" | "w" | "b" | "y" | "mul" | "add" | "sig" | "loss";

type Values = {
  x: number;
  w: number;
  b: number;
  y: number;
  u: number;
  z: number;
  yh: number;
  L: number;
  gyh: number;
  gz: number;
  gu: number;
  gb: number;
  gw: number;
  gx: number;
};

function compute(x: number, w: number, b: number, y: number): Values {
  const u = w * x;
  const z = u + b;
  const yh = sigmoid(z);
  const L = (yh - y) ** 2;
  const gyh = 2 * (yh - y);
  const gz = gyh * yh * (1 - yh);
  const gu = gz;
  return { x, w, b, y, u, z, yh, L, gyh, gz, gu, gb: gz, gw: gu * x, gx: gu * w };
}

const SYMBOLS: Record<NodeId, string> = { x: "x", w: "w", b: "b", y: "y", mul: "×", add: "+", sig: "σ", loss: "L" };
const LEAVES = new Set<NodeId>(["x", "w", "b", "y"]);

type Anchor = { x: number; y: number; anchor: "start" | "middle" | "end" };
type Layout = {
  viewBox: string;
  pos: Record<NodeId, { cx: number; cy: number }>;
  /** Where a node's value and its gradient are written. */
  label: (id: NodeId, cx: number, cy: number) => { value: Anchor; grad: Anchor };
};

// Wide containers: left to right.
const WIDE: Layout = {
  viewBox: "0 0 540 236",
  pos: {
    x: { cx: 40, cy: 52 },
    w: { cx: 40, cy: 142 },
    mul: { cx: 150, cy: 97 },
    b: { cx: 150, cy: 192 },
    add: { cx: 262, cy: 132 },
    sig: { cx: 374, cy: 132 },
    y: { cx: 374, cy: 210 },
    loss: { cx: 490, cy: 132 },
  },
  label: (id, cx, cy) => ({
    value: { x: cx, y: cy - R - 7, anchor: "middle" },
    grad: id === "b" || id === "y" ? { x: cx + R + 6, y: cy + 4, anchor: "start" } : { x: cx, y: cy + R + 15, anchor: "middle" },
  }),
};

// Narrow containers (a solution panel on a phone): top to bottom, so the text stays readable.
const TALL: Layout = {
  viewBox: "0 0 280 392",
  pos: {
    x: { cx: 60, cy: 30 },
    w: { cx: 180, cy: 30 },
    mul: { cx: 120, cy: 108 },
    b: { cx: 40, cy: 170 },
    add: { cx: 120, cy: 196 },
    sig: { cx: 120, cy: 278 },
    y: { cx: 40, cy: 312 },
    loss: { cx: 120, cy: 360 },
  },
  label: (id, cx, cy) =>
    id === "x" || id === "b" || id === "y"
      ? { value: { x: cx, y: cy + R + 16, anchor: "middle" }, grad: { x: cx, y: cy + R + 31, anchor: "middle" } }
      : { value: { x: cx + R + 9, y: cy - 2, anchor: "start" }, grad: { x: cx + R + 9, y: cy + 14, anchor: "start" } },
};

const EDGES: [NodeId, NodeId][] = [
  ["x", "mul"],
  ["w", "mul"],
  ["mul", "add"],
  ["b", "add"],
  ["add", "sig"],
  ["sig", "loss"],
  ["y", "loss"],
];
const R = 19;

type Step = {
  phase: "start" | "forward" | "backward" | "update";
  title: string;
  /** Nodes whose value (forward) or gradient (backward) this step computes. */
  focus: NodeId[];
  /** Edges travelled in this step. */
  edges: [NodeId, NodeId][];
  text: string;
  /** Equation rows for the TexPanel (items of one row sit side by side when there is room). */
  rows: (v: Values, lr: number) => (string | string[])[];
};

const STEPS: Step[] = [
  {
    phase: "start",
    title: "The graph",
    focus: [],
    edges: [],
    text: "Each circle is one simple operation. Values flow forward, towards L; gradients will flow back, from L to every input.",
    rows: (v) => [[`x = ${tex(v.x)}`, `w = ${tex(v.w)}`, `b = ${tex(v.b)}`, `y = ${tex(v.y)}`]],
  },
  {
    phase: "forward",
    title: "Forward: multiply",
    focus: ["mul"],
    edges: [
      ["x", "mul"],
      ["w", "mul"],
    ],
    text: "The first operation multiplies the weight by the input.",
    rows: (v) => [`u = w\\,x = ${texP(v.w)}\\cdot${texP(v.x)} = ${tex(v.u, 4)}`],
  },
  {
    phase: "forward",
    title: "Forward: add the bias",
    focus: ["add"],
    edges: [
      ["mul", "add"],
      ["b", "add"],
    ],
    text: "Adding the bias gives the pre-activation z.",
    rows: (v) => [`z = u + b = ${tex(v.u, 4)} + ${texP(v.b)} = ${tex(v.z, 4)}`],
  },
  {
    phase: "forward",
    title: "Forward: activation",
    focus: ["sig"],
    edges: [["add", "sig"]],
    text: "The sigmoid squashes z into a prediction between 0 and 1.",
    rows: (v) => [`\\hat y = \\sigma(z) = \\frac{1}{1 + e^{-${texP(v.z, 4)}}} = ${tex(v.yh, 4)}`],
  },
  {
    phase: "forward",
    title: "Forward: loss",
    focus: ["loss"],
    edges: [
      ["sig", "loss"],
      ["y", "loss"],
    ],
    text: "The loss compares the prediction with the target. The forward pass is done; keep every value, the backward pass needs them.",
    rows: (v) => [`L = (\\hat y - y)^2 = (${tex(v.yh, 4)} - ${tex(v.y)})^2 = ${tex(v.L, 4)}`],
  },
  {
    phase: "backward",
    title: "Backward: loss node",
    focus: ["sig"],
    edges: [["sig", "loss"]],
    text: "Start at the end: how does L change when ŷ changes? Differentiate the square.",
    rows: (v) => [`\\frac{\\partial L}{\\partial \\hat y} = 2(\\hat y - y) = 2\\cdot${texP(v.yh - v.y, 4)} = ${tex(v.gyh, 4)}`],
  },
  {
    phase: "backward",
    title: "Backward: through the sigmoid",
    focus: ["add"],
    edges: [["add", "sig"]],
    text: "Chain rule: multiply the gradient that arrived by the local derivative σ′(z) = ŷ(1 − ŷ). Note it reuses ŷ from the forward pass.",
    rows: (v) => [
      `\\frac{\\partial L}{\\partial z} = \\frac{\\partial L}{\\partial \\hat y}\\,\\hat y(1-\\hat y) = ${texP(v.gyh, 4)}\\cdot ${tex(v.yh * (1 - v.yh), 4)} = ${tex(v.gz, 4)}`,
    ],
  },
  {
    phase: "backward",
    title: "Backward: through the addition",
    focus: ["mul", "b"],
    edges: [
      ["mul", "add"],
      ["b", "add"],
    ],
    text: "An addition passes the gradient unchanged to every input: its local derivatives are all 1.",
    rows: (v) => [
      [
        `\\frac{\\partial L}{\\partial u} = \\frac{\\partial L}{\\partial z}\\cdot 1 = ${tex(v.gu, 4)}`,
        `\\frac{\\partial L}{\\partial b} = \\frac{\\partial L}{\\partial z}\\cdot 1 = ${tex(v.gb, 4)}`,
      ],
    ],
  },
  {
    phase: "backward",
    title: "Backward: through the multiplication",
    focus: ["w", "x"],
    edges: [
      ["x", "mul"],
      ["w", "mul"],
    ],
    text: "A multiplication swaps: the gradient for w is scaled by x, the gradient for x by w.",
    rows: (v) => [
      [
        `\\frac{\\partial L}{\\partial w} = \\frac{\\partial L}{\\partial u}\\,x = ${texP(v.gu, 4)}\\cdot${texP(v.x)} = ${tex(v.gw, 4)}`,
        `\\frac{\\partial L}{\\partial x} = \\frac{\\partial L}{\\partial u}\\,w = ${texP(v.gu, 4)}\\cdot${texP(v.w)} = ${tex(v.gx, 4)}`,
      ],
    ],
  },
  {
    phase: "update",
    title: "Update",
    focus: ["w", "b"],
    edges: [],
    text: "A gradient descent step moves each parameter against its gradient. Run the forward pass again with the new values and the loss is lower.",
    rows: (v, lr) => [
      [
        `w \\leftarrow ${tex(v.w)} - ${tex(lr)}\\cdot${texP(v.gw, 4)} = ${tex(v.w - lr * v.gw, 4)}`,
        `b \\leftarrow ${tex(v.b)} - ${tex(lr)}\\cdot${texP(v.gb, 4)} = ${tex(v.b - lr * v.gb, 4)}`,
      ],
    ],
  },
];

const FORWARD_AT: Partial<Record<NodeId, number>> = { mul: 1, add: 2, sig: 3, loss: 4 };
const GRAD_AT: Partial<Record<NodeId, number>> = { loss: 5, sig: 5, add: 6, mul: 7, b: 7, w: 8, x: 8 };

function nodeValue(id: NodeId, v: Values): { name: string; value: number } {
  switch (id) {
    case "mul":
      return { name: "u", value: v.u };
    case "add":
      return { name: "z", value: v.z };
    case "sig":
      return { name: "ŷ", value: v.yh };
    case "loss":
      return { name: "L", value: v.L };
    default:
      return { name: id, value: v[id] };
  }
}

function nodeGrad(id: NodeId, v: Values): { name: string; value: number } | null {
  switch (id) {
    case "loss":
      return { name: "L", value: 1 };
    case "sig":
      return { name: "ŷ", value: v.gyh };
    case "add":
      return { name: "z", value: v.gz };
    case "mul":
      return { name: "u", value: v.gu };
    case "b":
      return { name: "b", value: v.gb };
    case "w":
      return { name: "w", value: v.gw };
    case "x":
      return { name: "x", value: v.gx };
    default:
      return null;
  }
}

/** Line between two node rims with an arrowhead at the `to` end. */
function arrow(L: Layout, a: NodeId, c: NodeId, reverse: boolean) {
  const [from, to] = reverse ? [L.pos[c], L.pos[a]] : [L.pos[a], L.pos[c]];
  const dx = to.cx - from.cx;
  const dy = to.cy - from.cy;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const x1 = from.cx + ux * (R + 2);
  const y1 = from.cy + uy * (R + 2);
  const x2 = to.cx - ux * (R + 3);
  const y2 = to.cy - uy * (R + 3);
  const head = `${x2},${y2} ${x2 - ux * 8 - uy * 4},${y2 - uy * 8 + ux * 4} ${x2 - ux * 8 + uy * 4},${y2 - uy * 8 - ux * 4}`;
  return { x1, y1, x2: x2 - ux * 6, y2: y2 - uy * 6, head };
}

export function BackpropGraph({ x = 2, w = 0.5, b = -0.5, y = 1, lr = 0.5, title = "Backpropagation, step by step" }: BackpropGraphProps) {
  const [inputs, setInputs] = useState({ x, w, b, y });
  const [i, setI] = useState(0);
  const v = compute(inputs.x, inputs.w, inputs.b, inputs.y);
  const step = STEPS[i];
  const last = STEPS.length - 1;

  const w2 = v.w - lr * v.gw;
  const b2 = v.b - lr * v.gb;
  const L2 = compute(v.x, w2, b2, v.y).L;
  const changed = i !== 0 || inputs.x !== x || inputs.w !== w || inputs.b !== b || inputs.y !== y;

  return (
    <WidgetFrame
      title={title}
      hint="One sigmoid neuron with squared loss. Step forward through the graph, then back. Change the inputs at any time: every number updates."
      footer={
        <>
          <Button onClick={() => setI((n) => Math.max(0, n - 1))} disabled={i === 0}>
            Back
          </Button>
          <Button variant="primary" onClick={() => setI((n) => Math.min(last, n + 1))} disabled={i === last}>
            {i === 0 ? "Start forward pass" : i === 4 ? "Start backward pass" : i === 8 ? "Update weights" : "Next"}
          </Button>
          <Button
            onClick={() => {
              setI(0);
              setInputs({ x, w, b, y });
            }}
            disabled={!changed}
          >
            Reset
          </Button>
          <span className="ml-auto pr-1 text-xs text-muted-foreground tabular-nums">
            Step {i} of {last}
          </span>
        </>
      }
    >
      <div className="flex items-baseline gap-2">
        <span
          className={cx(
            "rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold tracking-[0.08em] uppercase",
            step.phase === "backward" || step.phase === "update" ? "bg-accent-soft text-accent" : "bg-muted text-muted-foreground",
          )}
        >
          {step.phase === "start" ? "Setup" : step.phase}
        </span>
        <span className="font-semibold">{step.title}</span>
      </div>

      <div className="mt-2 hidden @md:block">
        <Graph layout={WIDE} step={step} i={i} v={v} />
      </div>
      <div className="mx-auto mt-2 max-w-[20rem] @md:hidden">
        <Graph layout={TALL} step={step} i={i} v={v} />
      </div>

      <div className="mt-1 text-[13px] text-muted-foreground" aria-live="polite">
        {step.text}
        {step.phase === "backward" || step.phase === "update" ? <span className="text-accent"> Gradients ∂L/∂· are in colour under each node.</span> : null}
      </div>

      <div key={i} className="mt-3 animate-fade-in">
        <TexPanel rows={step.rows(v, lr)} />
      </div>

      {step.phase === "update" ? (
        <div className="mt-3 grid animate-fade-up grid-cols-3 gap-3 rounded-lg border border-correct/30 bg-correct-soft px-3 py-2.5">
          <Stat label="Loss before" value={fmt(v.L, 4)} />
          <Stat label="Loss after" value={fmt(L2, 4)} tone={L2 < v.L ? "correct" : "wrong"} />
          <Stat label="Change" value={`${fmt(((L2 - v.L) / v.L) * 100, 1)}%`} tone={L2 < v.L ? "correct" : "wrong"} />
        </div>
      ) : null}

      <div className="mt-3 grid grid-cols-2 gap-x-4 @lg:grid-cols-4">
        <Slider label="x" value={inputs.x} min={-3} max={3} step={0.1} onChange={(n) => setInputs({ ...inputs, x: n })} format={(n) => fmt(n, 2)} />
        <Slider label="w" value={inputs.w} min={-2} max={2} step={0.05} onChange={(n) => setInputs({ ...inputs, w: n })} format={(n) => fmt(n, 2)} />
        <Slider label="b" value={inputs.b} min={-2} max={2} step={0.05} onChange={(n) => setInputs({ ...inputs, b: n })} format={(n) => fmt(n, 2)} />
        <Slider label="y (target)" value={inputs.y} min={0} max={1} step={0.05} onChange={(n) => setInputs({ ...inputs, y: n })} format={(n) => fmt(n, 2)} />
      </div>
    </WidgetFrame>
  );
}

function Graph({ layout, step, i, v }: { layout: Layout; step: Step; i: number; v: Values }) {
  const hasValue = (id: NodeId) => (FORWARD_AT[id] ?? 0) <= i;
  const hasGrad = (id: NodeId) => GRAD_AT[id] !== undefined && (GRAD_AT[id] as number) <= i;
  const isActiveEdge = (a: NodeId, c: NodeId) => step.edges.some(([p, q]) => p === a && q === c);
  return (
    <svg viewBox={layout.viewBox} className="h-auto w-full" role="img" aria-label={`Computational graph, step ${i}: ${step.title}`}>
      {EDGES.map(([a, c]) => {
        const g = arrow(layout, a, c, false);
        const active = isActiveEdge(a, c) && step.phase === "forward";
        return (
          <g key={`${a}-${c}`} className={active ? "stroke-foreground fill-foreground" : "stroke-border fill-border"}>
            <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} strokeWidth={active ? 2.2 : 1.4} />
            <polygon points={g.head} stroke="none" />
          </g>
        );
      })}
      {step.phase === "backward"
        ? step.edges.map(([a, c]) => {
            const g = arrow(layout, a, c, true);
            return (
              <g key={`back-${a}-${c}`} className="animate-fade-in fill-accent stroke-accent">
                <line x1={g.x1} y1={g.y1} x2={g.x2} y2={g.y2} strokeWidth="2.4" strokeDasharray="5 3" />
                <polygon points={g.head} stroke="none" />
              </g>
            );
          })
        : null}
      {(Object.keys(layout.pos) as NodeId[]).map((id) => {
        const n = layout.pos[id];
        const leaf = LEAVES.has(id);
        const at = layout.label(id, n.cx, n.cy);
        const focus = step.focus.includes(id);
        const val = nodeValue(id, v);
        const grad = nodeGrad(id, v);
        const showVal = hasValue(id);
        const showGrad = grad !== null && hasGrad(id);
        const shape = leaf ? (
          <rect x={n.cx - R + 2} y={n.cy - R + 2} width={2 * R - 4} height={2 * R - 4} rx="7" />
        ) : (
          <circle cx={n.cx} cy={n.cy} r={R} />
        );
        return (
          <g key={id}>
            <g
              className={cx(
                "transition-colors duration-200",
                focus && step.phase !== "forward" ? "fill-accent-soft stroke-accent" : focus ? "fill-subtle stroke-foreground" : "fill-background stroke-border",
              )}
              strokeWidth={focus ? 2.2 : 1.4}
            >
              {shape}
            </g>
            <text x={n.cx} y={n.cy + 5} textAnchor="middle" className={cx("text-[15px]", leaf ? "fill-foreground italic" : "fill-foreground font-semibold")}>
              {SYMBOLS[id]}
            </text>
            {showVal ? (
              <text x={at.value.x} y={at.value.y} textAnchor={at.value.anchor} className="animate-fade-in fill-foreground text-[12.5px] font-medium tabular-nums">
                {leaf ? fmt(val.value, 3) : `${val.name} = ${fmt(val.value, 3)}`}
              </text>
            ) : null}
            {showGrad && id !== "loss" ? (
              <text
                x={at.grad.x}
                y={at.grad.y}
                textAnchor={at.grad.anchor}
                className="animate-fade-in fill-accent text-[12px] font-semibold tabular-nums"
              >
                {fmt(grad.value, 3)}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
