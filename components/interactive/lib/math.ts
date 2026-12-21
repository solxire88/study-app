// Shared helpers for widgets (not a widget, not registered). Pure functions only: deterministic and offline.

/** Linear map from [d0, d1] to [r0, r1]. */
export function scale(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  return (v) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
}

/** n evenly spaced values from a to b (inclusive). */
export function linspace(a: number, b: number, n: number): number[] {
  return Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Round to `digits` decimals and drop trailing zeros; never prints "-0". Plain text, with a real minus sign. */
export function fmt(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return v > 0 ? "∞" : "−∞";
  if (Math.abs(v) >= 1e6) return v.toExponential(2).replace("-", "−");
  const r = Number(v.toFixed(digits));
  return (Object.is(r, -0) ? 0 : r).toString().replace("-", "−");
}

/** Same rounding as fmt, as TeX. */
export function tex(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return v > 0 ? "\\infty" : "-\\infty";
  if (Math.abs(v) >= 1e6) {
    const [m, e] = v.toExponential(2).split("e");
    return `${m} \\times 10^{${Number(e)}}`;
  }
  const r = Number(v.toFixed(digits));
  return (Object.is(r, -0) ? 0 : r).toString();
}

/** TeX number wrapped in parentheses when negative, for products like (0.5)(-2). */
export function texP(v: number, digits = 3): string {
  const s = tex(v, digits);
  return s.startsWith("-") ? `(${s})` : s;
}

export const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
