"use client";
// LOCKED (engine zone). "Progress 1 / 2" + thin bar, pinned at the bottom of the sidebar.
import { useProgress } from "@/engine/lib/progress";

export function ProgressIndicator() {
  const { doneCount, total } = useProgress();
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  return (
    <div className="min-w-0 flex-1 pb-1.5">
      <div className="mb-1.5 flex items-baseline justify-between text-xs text-muted-foreground">
        <span id="progress-label">Progress</span>
        <span className="font-medium tabular-nums">
          {doneCount} / {total}
        </span>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded bg-border"
        role="progressbar"
        aria-labelledby="progress-label"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={doneCount}
      >
        <div className="h-full rounded bg-accent transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
