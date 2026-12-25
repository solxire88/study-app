"use client";
// EXTENSION ZONE widget (sample module): what an eigenvector is. Turn the vector v with the slider; the widget draws
// v and A·v. When they lie on the same line, v is an eigenvector and the stretch factor is the eigenvalue.
//
// Usage in MDX:
//   <EigenExplorer />
//   <EigenExplorer matrix="shear" />
import { useState } from "react";
import { Segmented, Slider, Stat } from "../lib/Controls";
import { TexPanel } from "../lib/TexPanel";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx, fmt, scale, tex } from "../lib/math";

export type EigenMatrixId = "symmetric" | "triangular" | "rotation";

export interface EigenExplorerProps {
  /** Which matrix to start with. Default "symmetric". */
  matrix?: EigenMatrixId;
  /** Starting angle of v, in degrees. Default 20. */
  angle?: number;
  title?: string;
}

type M = [number, number, number, number];

const MATRICES: Record<EigenMatrixId, { label: string; m: M; note: string }> = {
  symmetric: { label: "Symmetric", m: [2, 1, 1, 2], note: "Eigenvalues 3 and 1, along 45° and 135°. A symmetric matrix always has perpendicular eigenvectors." },
  triangular: { label: "Triangular", m: [3, 1, 0, 2], note: "Eigenvalues 3 and 2, along 0° and 135°. The eigenvectors are not perpendicular." },
  rotation: { label: "Rotation 90°", m: [0, -1, 1, 0], note: "No real eigenvector: every vector is turned off its own line. The eigenvalues are ±i." },
};

const S = 280;
const R = 4.2;

export function EigenExplorer({ matrix = "symmetric", angle = 20, title = "Hunt the eigenvector" }: EigenExplorerProps) {
  const [id, setId] = useState<EigenMatrixId>(matrix);
  const [deg, setDeg] = useState(angle);
  const [a, b, c, d] = MATRICES[id].m;
  const rad = (deg * Math.PI) / 180;
  const vx = Math.cos(rad);
  const vy = Math.sin(rad);
  const wx = a * vx + b * vy;
  const wy = c * vx + d * vy;
  const len = Math.hypot(wx, wy);
  const cross = vx * wy - vy * wx; // zero when v and Av are parallel
  const aligned = Math.abs(cross) / len < 0.02;
  const lambda = aligned ? vx * wx + vy * wy : null; // signed stretch along v
  const tr = a + d;
  const det = a * d - b * c;
  const disc = (tr * tr) / 4 - det;
  const eig = disc >= 0 ? [tr / 2 + Math.sqrt(disc), tr / 2 - Math.sqrt(disc)] : null;

  const sx = scale(-R, R, 8, S - 8);
  const sy = scale(-R, R, S - 8, 8);

  return (
    <WidgetFrame
      title={title}
      hint="Turn v. The accent arrow is v, the dark arrow is A·v. They only line up for special directions."
      footer={
        <Segmented
          label="Matrix"
          options={(Object.keys(MATRICES) as EigenMatrixId[]).map((k) => ({ value: k, label: MATRICES[k].label }))}
          value={id}
          onChange={setId}
        />
      }
    >
      <div className="grid items-start gap-4 @lg:grid-cols-[minmax(0,17.5rem)_1fr]">
        <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto h-auto w-full max-w-[17.5rem] rounded-lg border bg-background" role="img" aria-label={`Vector v at ${deg} degrees and its image under the matrix${aligned ? "; they are parallel, so v is an eigenvector" : ""}`}>
          <line x1={sx(-R)} y1={sy(0)} x2={sx(R)} y2={sy(0)} className="stroke-border" />
          <line x1={sx(0)} y1={sy(-R)} x2={sx(0)} y2={sy(R)} className="stroke-border" />
          <line x1={sx(-vx * R * 1.5)} y1={sy(-vy * R * 1.5)} x2={sx(vx * R * 1.5)} y2={sy(vy * R * 1.5)} className={aligned ? "stroke-correct" : "stroke-border"} strokeWidth={aligned ? 2 : 1} strokeDasharray="4 4" />
          <defs>
            <marker id="eg-v" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 8 4 0 8z" className="fill-accent" />
            </marker>
            <marker id="eg-w" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0 8 4 0 8z" className="fill-foreground" />
            </marker>
          </defs>
          <line x1={sx(0)} y1={sy(0)} x2={sx(wx)} y2={sy(wy)} className="stroke-foreground" strokeWidth="2.6" markerEnd="url(#eg-w)" />
          <line x1={sx(0)} y1={sy(0)} x2={sx(vx)} y2={sy(vy)} className="stroke-accent" strokeWidth="2.6" markerEnd="url(#eg-v)" />
          <text x={sx(vx) + 6} y={sy(vy) - 6} className="fill-accent text-[12px] font-semibold">
            v
          </text>
          <text x={sx(wx) + 6} y={sy(wy) - 6} className="fill-foreground text-[12px] font-semibold">
            Av
          </text>
        </svg>

        <div className="min-w-0 space-y-3">
          <TexPanel rows={[`A = \\begin{pmatrix} ${tex(a)} & ${tex(b)} \\\\ ${tex(c)} & ${tex(d)} \\end{pmatrix}`, `Av = \\begin{pmatrix} ${tex(wx, 2)} \\\\ ${tex(wy, 2)} \\end{pmatrix}`]} />
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-subtle px-3 py-2.5">
            <Stat label="Angle of v" value={`${deg}°`} />
            <Stat label="Parallel?" value={aligned ? "Yes" : "No"} tone={aligned ? "correct" : undefined} />
            <Stat label="Eigenvalue found" value={lambda === null ? "–" : fmt(lambda, 2)} tone={aligned ? "correct" : undefined} />
          </div>
          <p className={cx("rounded-lg border px-3 py-2 text-[13px]", aligned && "border-correct/30 bg-correct-soft")} aria-live="polite">
            {aligned
              ? `Found one. A just stretches v by ${fmt(lambda ?? 0, 2)}, without turning it. That is an eigenvector with eigenvalue λ = ${fmt(lambda ?? 0, 2)}.`
              : MATRICES[id].note}
          </p>
          <Slider label="Direction of v" value={deg} min={0} max={180} step={5} onChange={setDeg} format={(v) => `${v}°`} />
          <p className="text-[12.5px] text-muted-foreground">
            {eig ? <>Characteristic polynomial roots: λ = {fmt(eig[0], 2)} and {fmt(eig[1], 2)}.</> : <>The characteristic polynomial has no real root.</>}
          </p>
        </div>
      </div>
    </WidgetFrame>
  );
}
