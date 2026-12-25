"use client";
// EXTENSION ZONE widget (sample module): the Strategy pattern and the open/closed principle. A shopping cart prices an
// order with one of several discount rules. Compare a cart full of if/else with a cart that delegates to a strategy,
// then add a new rule and count which files had to change.
//
// Usage in MDX:
//   <PatternSwitcher />
import { useState } from "react";
import { Button, Segmented, Stat } from "../lib/Controls";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx } from "../lib/math";

export interface PatternSwitcherProps {
  /** Starting design. Default "ifelse". */
  design?: "ifelse" | "strategy";
  title?: string;
}

type Design = "ifelse" | "strategy";
type RuleId = "regular" | "student" | "friday" | "loyalty";

const SUBTOTAL = 6600; // cents: notebook 12.00 + backpack 48.00 + pens 6.00

const RULES: Record<RuleId, { label: string; cents: (s: number) => number; class: string }> = {
  regular: { label: "Regular", cents: (s) => s, class: "RegularPrice" },
  student: { label: "Student, 15% off", cents: (s) => s - Math.round(s * 0.15), class: "StudentPrice" },
  friday: { label: "Black Friday, 30% off over 50", cents: (s) => (s >= 5000 ? s - Math.round(s * 0.3) : s), class: "BlackFridayPrice" },
  loyalty: { label: "Loyalty, 10% off", cents: (s) => s - Math.round(s * 0.1), class: "LoyaltyPrice" },
};

const euro = (c: number) => `${(c / 100).toFixed(2)} €`;

interface Line {
  text: string;
  changed?: boolean;
}

function ifElseCode(withLoyalty: boolean): Line[] {
  return [
    { text: "class Cart {" },
    { text: "  total(kind: string): number {" },
    { text: "    const s = this.subtotal();" },
    { text: '    if (kind === "student") return s * 0.85;' },
    { text: '    if (kind === "friday") return s >= 50 ? s * 0.7 : s;' },
    ...(withLoyalty ? [{ text: '    if (kind === "loyalty") return s * 0.9;', changed: true }] : []),
    { text: "    return s;" },
    { text: "  }" },
    { text: "}" },
  ];
}

function strategyCode(withLoyalty: boolean): { cart: Line[]; rules: Line[] } {
  return {
    cart: [
      { text: "class Cart {" },
      { text: "  constructor(private price: PricingStrategy) {}" },
      { text: "  total(): number {" },
      { text: "    return this.price.apply(this.subtotal());" },
      { text: "  }" },
      { text: "}" },
    ],
    rules: [
      { text: "interface PricingStrategy { apply(s: number): number }" },
      { text: "class StudentPrice implements PricingStrategy { /* s * 0.85 */ }" },
      { text: "class BlackFridayPrice implements PricingStrategy { /* ... */ }" },
      ...(withLoyalty ? [{ text: "class LoyaltyPrice implements PricingStrategy { /* s * 0.9 */ }", changed: true }] : []),
    ],
  };
}

function Code({ lines, file }: { lines: Line[]; file: string }) {
  return (
    <figure className="min-w-0 overflow-hidden rounded-lg border bg-background">
      <figcaption className="border-b bg-subtle px-3 py-1 font-mono text-[11.5px] text-muted-foreground">{file}</figcaption>
      <pre className="overflow-x-auto py-2 font-mono text-[12px] leading-[1.65]">
        {lines.map((l, i) => (
          <div key={i} className={cx("px-3 whitespace-pre", l.changed && "border-l-2 border-accent bg-accent/10")}>
            {l.text || " "}
          </div>
        ))}
      </pre>
    </figure>
  );
}

export function PatternSwitcher({ design = "ifelse", title = "Strategy pattern: if/else versus delegation" }: PatternSwitcherProps) {
  const [d, setD] = useState<Design>(design);
  const [rule, setRule] = useState<RuleId>("student");
  const [added, setAdded] = useState(false);

  const rules = (added ? ["regular", "student", "friday", "loyalty"] : ["regular", "student", "friday"]) as RuleId[];
  const active = rules.includes(rule) ? rule : "regular";
  const total = RULES[active].cents(SUBTOTAL);
  const strat = strategyCode(added);
  const filesTouched = !added ? 0 : d === "ifelse" ? 1 : 0;

  return (
    <WidgetFrame
      title={title}
      hint="The cart holds a notebook, a backpack and pens (66.00 €). Pick a pricing rule, then add a new one and see what has to change in the existing code."
      footer={
        <>
          <Segmented
            label="Design"
            options={[
              { value: "ifelse", label: "if / else" },
              { value: "strategy", label: "Strategy" },
            ]}
            value={d}
            onChange={setD}
          />
          <div className="ml-auto flex gap-1">
            <Button variant="primary" disabled={added} onClick={() => { setAdded(true); setRule("loyalty"); }}>
              Add a loyalty rule
            </Button>
            <Button disabled={!added} onClick={() => { setAdded(false); setRule("regular"); }}>
              Undo
            </Button>
          </div>
        </>
      }
    >
      <div className="mb-3">
        <Segmented label="Pricing rule" options={rules.map((r) => ({ value: r, label: RULES[r].label }))} value={active} onChange={setRule} />
      </div>
      <div className="grid gap-3 @2xl:grid-cols-2">
        {d === "ifelse" ? (
          <Code lines={ifElseCode(added)} file="Cart.ts (knows every rule)" />
        ) : (
          <div className="min-w-0 space-y-3">
            <Code lines={strat.cart} file="Cart.ts (knows only the interface)" />
            <Code lines={strat.rules} file={`pricing.ts (one class per rule${active === "regular" ? "" : `, now using ${RULES[active].class}`})`} />
          </div>
        )}
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-3 gap-3 rounded-lg bg-subtle px-3 py-2.5">
            <Stat label="Subtotal" value={euro(SUBTOTAL)} />
            <Stat label="Total" value={euro(total)} tone="accent" />
            <Stat label="Saved" value={euro(SUBTOTAL - total)} />
          </div>
          <p className="rounded-lg border px-3 py-2 text-[13px]" aria-live="polite">
            {!added
              ? d === "ifelse"
                ? "Every rule is a branch inside Cart. It works, but Cart must be opened again for each new rule."
                : "Cart asks the strategy for the price and knows nothing else. Each rule lives in its own class."
              : filesTouched
                ? "Adding the loyalty rule meant editing Cart.ts, which already worked. Every edit risks breaking the rules next to it, and the file grows with each rule."
                : "Adding the loyalty rule meant writing one new class. Cart.ts did not change: it is closed for modification and open for extension."}
          </p>
          <p className="text-[12.5px] text-muted-foreground">Existing files edited for the new rule: {added ? (d === "ifelse" ? "1 (Cart.ts)" : "0") : "none yet"}</p>
        </div>
      </div>
    </WidgetFrame>
  );
}
