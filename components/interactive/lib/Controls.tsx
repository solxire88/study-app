// Shared helpers (not registered): the small controls widgets are built from.
// Tokens only, 44px touch targets, visible labels.
import { cx } from "./math";

export interface SliderProps {
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  /** Readout next to the label; also the screen-reader value. */
  format?: (v: number) => string;
}

export function Slider({ label, value, min, max, step, onChange, format = String }: SliderProps) {
  const shown = format(value);
  return (
    <label className="block min-w-0">
      <span className="flex items-baseline justify-between gap-2 text-[12.5px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-foreground tabular-nums">{shown}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="-mt-1 block h-11 w-full cursor-pointer accent-accent"
      />
    </label>
  );
}

export interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: "primary" | "ghost";
}

export function Button({ variant = "ghost", className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={cx(
        "inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[9px] px-3.5 text-[13px] font-semibold transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.98] disabled:cursor-default disabled:opacity-45 disabled:active:scale-100",
        variant === "primary" ? "bg-accent text-accent-foreground hover:bg-accent/90" : "text-foreground/80 hover:bg-subtle hover:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export interface SegmentedProps<T extends string> {
  label: string;
  options: readonly { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
}

export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-[10px] bg-muted p-[3px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            "min-h-11 cursor-pointer rounded-[7px] px-3 text-[12.5px] font-medium transition-colors duration-150",
            o.value === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Small label/value pair for readouts ("Loss 0.142"). */
export function Stat({ label, value, tone }: { label: React.ReactNode; value: React.ReactNode; tone?: "accent" | "correct" | "wrong" }) {
  return (
    <div className="min-w-0">
      <div className="text-[10.5px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{label}</div>
      <div
        className={cx(
          "text-[15px] font-semibold tabular-nums",
          tone === "accent" && "text-accent",
          tone === "correct" && "text-correct",
          tone === "wrong" && "text-wrong",
        )}
      >
        {value}
      </div>
    </div>
  );
}
