"use client";
// LOCKED (engine zone). Shows the messages sent with toast(): bottom centre, gone after 6 s.
// The timer waits while the pointer or the keyboard focus is on the message, so its button stays reachable.
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { cn } from "@/engine/lib/utils";
import { dismissToast, toastStore, type ToastItem } from "@/engine/lib/toast";

const DURATION_MS = 6000;
const LEAVE_MS = 150;
const button = "inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-subtle";

function Toast({ item }: { item: ToastItem }) {
  const [paused, setPaused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<number | undefined>(undefined);

  const leave = useCallback(() => {
    setLeaving(true);
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => dismissToast(item.id), LEAVE_MS);
  }, [item.id]);

  useEffect(() => {
    if (paused) return;
    const t = window.setTimeout(leave, DURATION_MS);
    return () => window.clearTimeout(t);
  }, [paused, leave]);

  return (
    <div
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        "pointer-events-auto flex max-w-full items-center gap-1 rounded-[11px] border bg-background py-1 pr-1 pl-4 text-[13.5px] shadow-lg",
        leaving ? "animate-toast-out" : "animate-toast-in",
      )}
    >
      <span className="min-w-0 py-1.5 pr-2">{item.message}</span>
      {item.action ? (
        <button
          type="button"
          className={cn(button, "px-3 font-semibold text-accent")}
          onClick={() => {
            item.action?.onClick();
            leave();
          }}
        >
          {item.action.label}
        </button>
      ) : null}
      <button type="button" className={cn(button, "w-11 text-muted-foreground hover:text-foreground")} aria-label="Dismiss message" onClick={leave}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

export function Toaster() {
  const items = useSyncExternalStore(toastStore.subscribe, toastStore.get, toastStore.getServer);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      data-print-hide
      className="pointer-events-none fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 lg:bottom-6"
    >
      {items.map((t) => (
        <Toast key={t.id} item={t} />
      ))}
    </div>
  );
}
