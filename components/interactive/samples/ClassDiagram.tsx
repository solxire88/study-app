"use client";
// EXTENSION ZONE widget (sample module): the Observer pattern as a UML class diagram. Tap a class to read its
// responsibility, or press "Walk the notification" to follow one event step by step.
//
// Usage in MDX:
//   <ClassDiagram />
import { useState } from "react";
import { Button, Stat } from "../lib/Controls";
import { WidgetFrame } from "../lib/WidgetFrame";
import { cx } from "../lib/math";

export interface ClassDiagramProps {
  title?: string;
}

type ClassId = "subject" | "observer" | "phone" | "web";

interface Box {
  id: ClassId;
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
  stereotype?: string;
  members: string[];
  role: string;
}

const BOXES: Box[] = [
  {
    id: "subject",
    x: 10,
    y: 14,
    w: 150,
    h: 96,
    name: "WeatherStation",
    members: ["- temp: number", "+ attach(o: Observer)", "+ detach(o: Observer)", "+ setTemp(t: number)"],
    role: "The subject. It owns the state and a list of observers. When the state changes it calls update() on each of them, and it knows nothing else about them: only that they implement Observer.",
  },
  {
    id: "observer",
    x: 200,
    y: 14,
    w: 130,
    h: 66,
    name: "Observer",
    stereotype: "interface",
    members: ["+ update(t: number)"],
    role: "The contract. The subject depends on this interface, not on concrete displays (dependency inversion). Any class that implements update() can be plugged in.",
  },
  {
    id: "phone",
    x: 150,
    y: 148,
    w: 108,
    h: 62,
    name: "PhoneAlert",
    members: ["+ update(t: number)"],
    role: "A concrete observer. On update() it decides whether to send a notification. Adding it did not require any change to the subject (open/closed).",
  },
  {
    id: "web",
    x: 282,
    y: 148,
    w: 108,
    h: 62,
    name: "WebDashboard",
    members: ["+ update(t: number)"],
    role: "Another concrete observer. It redraws a chart on update(). The two observers do not know each other: each has a single responsibility.",
  },
];

const STEPS = [
  "A sensor calls station.setTemp(21). The subject stores the new value.",
  "The subject loops over its observer list and calls update(21) on each one, through the Observer interface.",
  "PhoneAlert.update(21) runs: it checks a threshold and sends nothing. WebDashboard.update(21) runs: it redraws the chart. The subject never learned which classes these were.",
];

export function ClassDiagram({ title = "Observer pattern: who knows whom" }: ClassDiagramProps) {
  const [sel, setSel] = useState<ClassId>("subject");
  const [step, setStep] = useState(0); // 0 = not walking
  const box = BOXES.find((b) => b.id === sel)!;
  const arrowOn = (n: number) => step === n;

  const pick = (id: ClassId) => {
    setSel(id);
    setStep(0);
  };

  return (
    <WidgetFrame
      title={title}
      hint="Hollow dashed arrows mean implements; the solid arrow means holds a list of. Select a class, or walk through one notification."
      footer={
        <div className="ml-auto flex gap-1">
          <Button variant="primary" onClick={() => setStep(step >= STEPS.length ? 1 : step + 1)}>
            {step === 0 ? "Walk the notification" : step >= STEPS.length ? "Walk again" : "Next step"}
          </Button>
          <Button disabled={step === 0} onClick={() => setStep(0)}>
            Clear
          </Button>
        </div>
      }
    >
      <div className="grid items-start gap-4 @xl:grid-cols-[minmax(0,26rem)_1fr]">
        <svg viewBox="0 0 400 224" className="h-auto w-full rounded-lg border bg-background" role="group" aria-label="Class diagram of the Observer pattern">
          <defs>
            <marker id="cd-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto">
              <path d="M1 1 9 5 1 9z" className="fill-background stroke-foreground" />
            </marker>
            <marker id="cd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto">
              <path d="M1 1 9 5 1 9" className="fill-none stroke-foreground" />
            </marker>
          </defs>
          {/* subject -> observer: holds a list */}
          <line x1="160" y1="40" x2="200" y2="40" className={arrowOn(2) ? "stroke-accent" : "stroke-foreground"} strokeWidth={arrowOn(2) ? 2.4 : 1.4} markerEnd="url(#cd-arrow)" />
          <text x="180" y="33" textAnchor="middle" className="fill-muted-foreground text-[9px]">
            0..*
          </text>
          {/* implements */}
          <path d="M204 148 L250 82" className="fill-none stroke-foreground" strokeDasharray="4 3" markerEnd="url(#cd-open)" />
          <path d="M336 148 L284 82" className="fill-none stroke-foreground" strokeDasharray="4 3" markerEnd="url(#cd-open)" />
          {/* walk highlights */}
          {arrowOn(3) ? (
            <>
              <path d="M265 80 L215 146" className="fill-none stroke-accent" strokeWidth="2.4" markerEnd="url(#cd-arrow)" />
              <path d="M265 80 L330 146" className="fill-none stroke-accent" strokeWidth="2.4" markerEnd="url(#cd-arrow)" />
            </>
          ) : null}
          {BOXES.map((b) => {
            const on = sel === b.id;
            const hot = (step === 1 && b.id === "subject") || (step === 2 && b.id === "observer") || (step === 3 && (b.id === "phone" || b.id === "web"));
            return (
              <g
                key={b.id}
                role="button"
                tabIndex={0}
                aria-pressed={on}
                aria-label={`${b.name}${b.stereotype ? ` (${b.stereotype})` : ""}`}
                onClick={() => pick(b.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    pick(b.id);
                  }
                }}
                className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-accent [&:focus-visible>rect:first-child]:stroke-[3]"
              >
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="2" className={cx(hot ? "fill-accent/15 stroke-accent" : on ? "fill-accent/10 stroke-accent" : "fill-subtle stroke-foreground")} strokeWidth={on || hot ? 2 : 1.2} />
                <line x1={b.x} y1={b.y + (b.stereotype ? 32 : 22)} x2={b.x + b.w} y2={b.y + (b.stereotype ? 32 : 22)} className="stroke-foreground" strokeWidth="1" />
                {b.stereotype ? (
                  <text x={b.x + b.w / 2} y={b.y + 13} textAnchor="middle" className="fill-muted-foreground text-[9px] italic">
                    {`«${b.stereotype}»`}
                  </text>
                ) : null}
                <text x={b.x + b.w / 2} y={b.y + (b.stereotype ? 27 : 15)} textAnchor="middle" className={cx("fill-foreground text-[11px] font-semibold", b.stereotype && "italic")}>
                  {b.name}
                </text>
                {b.members.map((m, i) => (
                  <text key={m} x={b.x + 6} y={b.y + (b.stereotype ? 46 : 36) + i * 14} className="fill-foreground font-mono text-[9px]">
                    {m}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>

        <div className="min-w-0 space-y-3">
          {step === 0 ? (
            <>
              <div className="rounded-lg bg-subtle px-3 py-2.5">
                <Stat label="Selected" value={<span className="text-[14px]">{box.name}</span>} tone="accent" />
              </div>
              <p className="rounded-lg border px-3 py-2 text-[13px]" aria-live="polite">
                {box.role}
              </p>
            </>
          ) : (
            <>
              <div className="rounded-lg bg-subtle px-3 py-2.5">
                <Stat label="Step" value={`${step} of ${STEPS.length}`} tone="accent" />
              </div>
              <p className="rounded-lg border border-accent/40 px-3 py-2 text-[13px]" aria-live="polite">
                {STEPS[step - 1]}
              </p>
            </>
          )}
        </div>
      </div>
    </WidgetFrame>
  );
}
