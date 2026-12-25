"use client";
// EXTENSION ZONE widget (sample module): a 2×2 matrix as a transformation of the plane. Change the four entries
// (or pick a preset) and watch the grid, the unit square and the basis vectors move. The determinant is the
// signed area of the image of the unit square.
//
// Usage in MDX:
//   <MatrixTransform />
//   <MatrixTransform m={[1, 1, 0, 1]} />
import { useState } from "react";
import { Segmented, Slider, Stat } from "../lib/Controls";
import { TexPanel } from "../lib/TexPanel";
import { WidgetFrame } from "../lib/WidgetFrame";
import { fmt, scale, tex } from "../lib/math";

export interface MatrixTransformProps {
  /** Starting matrix [a, b, c, d] for the map (x, y) -> (ax + by, cx + dy). Default: identity. */
  m?: [number, number, number, number];
  title?: string;
}

type M = [number, number, number, number];
type PresetId = "identity" | "rotate" | "shear" | "stretch" | "reflect" | "collapse";

const PRESETS: { id: PresetId; label: string; m: M }[] = [
  { id: "identity", label: "Identity", m: [1, 0, 0, 1] },
  { id: "rotate", label: "Rotate 45°", m: [Math.SQRT1_2, -Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2] },
  { id: "shear", label: "Shear", m: [1, 1, 0, 1] },
  { id: "stretch", label: "Stretch", m: [2, 0, 0, 0.5] },
  { id: "reflect", label: "Reflect", m: [-1, 0, 0, 1] },
  { id: "collapse", label: "Collapse", m: [1, 2, 0.5, 1] },
];

const S = 280;
const R = 3.5; // the viewport shows [-R, R]²

export function MatrixTransform({ m = [1, 0, 0, 1], title = "A matrix moves the plane" }: MatrixTransformProps) {
  const [mat, setMat] = useState<M>(m);
  const [a, b, c, d] = mat;
  const det = a * d - b * c;
  const tr = a + d;
  const apply = (x: number, y: number): [number, number] => [a * x + b * y, c * x + d * y];
  const sx = scale(-R, R, 8, S - 8);
  const sy = scale(-R, R, S - 8, 8);
  const P = (x: number, y: number) => {
    const [u, v] = apply(x, y);
    return `${sx(u)},${sy(v)}`;
  };
  const ticks = Array.from({ length: 13 }, (_, i) => i - 6);
  const set = (i: number, v: number) => setMat(mat.map((e, j) => (j === i ? v : e)) as M);
  const flat = Math.abs(det) < 0.005;
  const note = flat
    ? "Determinant 0: the whole plane is squashed onto a line (or a point). Information is lost, so this matrix has no inverse."
    : det < 0
      ? "Negative determinant: the plane is flipped over, orientation reverses. The area is scaled by |det|."
      : Math.abs(det - 1) < 0.005
        ? "Determinant 1: areas are preserved (a rotation or a shear, for instance)."
        : `The unit square (area 1) becomes a parallelogram of area ${fmt(Math.abs(det), 2)}.`;
  const active = PRESETS.find((p) => p.m.every((e, i) => Math.abs(e - mat[i]) < 1e-9))?.id;

  return (
    <WidgetFrame
      title={title}
      hint="Faint lines are the original grid, solid ones the grid after the map. The two arrows are the images of the basis vectors: they are the columns of the matrix."
      footer={
        <Segmented
          label="Presets"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={active ?? ("" as PresetId)}
          onChange={(id) => setMat([...PRESETS.find((p) => p.id === id)!.m] as M)}
        />
      }
    >
      <div className="grid items-start gap-4 @lg:grid-cols-[minmax(0,17.5rem)_1fr]">
        <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[17.5rem] rounded-lg border bg-background" role="img" aria-label={`The plane after the map with matrix a=${fmt(a, 2)}, b=${fmt(b, 2)}, c=${fmt(c, 2)}, d=${fmt(d, 2)}; determinant ${fmt(det, 2)}`}>
          {ticks.map((k) => (
            <g key={k}>
              <line x1={sx(k)} y1={sy(-R)} x2={sx(k)} y2={sy(R)} className="stroke-border" strokeWidth={k === 0 ? 1.4 : 0.6} opacity={k === 0 ? 1 : 0.7} />
              <line x1={sx(-R)} y1={sy(k)} x2={sx(R)} y2={sy(k)} className="stroke-border" strokeWidth={k === 0 ? 1.4 : 0.6} opacity={k === 0 ? 1 : 0.7} />
            </g>
          ))}
          {ticks.map((k) => (
            <g key={`t${k}`} className="stroke-accent/35" strokeWidth="1">
              <polyline fill="none" points={`${P(k, -6)} ${P(k, 6)}`} />
              <polyline fill="none" points={`${P(-6, k)} ${P(6, k)}`} />
            </g>
          ))}
          <polygon points={`${P(0, 0)} ${P(1, 0)} ${P(1, 1)} ${P(0, 1)}`} className="fill-accent/20 stroke-accent" strokeWidth="1.6" />
          <defs>
            <marker id="mt-i" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 8 4 0 8z" className="fill-accent" />
            </marker>
            <marker id="mt-j" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 8 4 0 8z" className="fill-foreground" />
            </marker>
          </defs>
          <line x1={sx(0)} y1={sy(0)} x2={sx(a)} y2={sy(c)} className="stroke-accent" strokeWidth="2.4" markerEnd="url(#mt-i)" />
          <line x1={sx(0)} y1={sy(0)} x2={sx(b)} y2={sy(d)} className="stroke-foreground" strokeWidth="2.4" markerEnd="url(#mt-j)" />
          <text x={sx(a) + 5} y={sy(c) - 5} className="fill-accent text-[12px] font-semibold">
            Ae₁
          </text>
          <text x={sx(b) + 5} y={sy(d) - 5} className="fill-foreground text-[12px] font-semibold">
            Ae₂
          </text>
        </svg>

        <div className="min-w-0 space-y-3">
          <TexPanel rows={[`A = \\begin{pmatrix} ${tex(a, 2)} & ${tex(b, 2)} \\\\ ${tex(c, 2)} & ${tex(d, 2)} \\end{pmatrix}`, `\\det A = ${tex(a, 2)}\\cdot${tex(d, 2)} - ${tex(b, 2)}\\cdot${tex(c, 2)} = ${tex(det, 2)}`]} />
          <div className="grid grid-cols-2 gap-3 rounded-lg bg-subtle px-3 py-2.5">
            <Stat label="Determinant" value={fmt(det, 2)} tone={flat ? "wrong" : "accent"} />
            <Stat label="Trace" value={fmt(tr, 2)} />
          </div>
          <p className="rounded-lg border px-3 py-2 text-[13px]" aria-live="polite">
            {note}
          </p>
          <div className="grid grid-cols-2 gap-x-4">
            <Slider label="a" value={a} min={-3} max={3} step={0.05} onChange={(v) => set(0, v)} format={(v) => fmt(v, 2)} />
            <Slider label="b" value={b} min={-3} max={3} step={0.05} onChange={(v) => set(1, v)} format={(v) => fmt(v, 2)} />
            <Slider label="c" value={c} min={-3} max={3} step={0.05} onChange={(v) => set(2, v)} format={(v) => fmt(v, 2)} />
            <Slider label="d" value={d} min={-3} max={3} step={0.05} onChange={(v) => set(3, v)} format={(v) => fmt(v, 2)} />
          </div>
        </div>
      </div>
    </WidgetFrame>
  );
}
