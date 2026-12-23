"use client";
// LOCKED (engine zone). Short messages at the bottom of the screen. Call toast() from any event handler;
// <Toaster> in the root layout shows them. No dependency, no provider.

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: number;
  message: string;
  action?: ToastAction;
}

const MAX = 3;
const EMPTY: ToastItem[] = [];
const listeners = new Set<() => void>();
let items = EMPTY;
let nextId = 1;

const emit = (next: ToastItem[]) => {
  items = next;
  listeners.forEach((l) => l());
};

export function toast(message: string, action?: ToastAction) {
  // The same message again replaces the old one instead of piling up.
  const rest = items.filter((t) => t.message !== message || t.action);
  emit([...rest, { id: nextId++, message, action }].slice(-MAX));
}

export const dismissToast = (id: number) => emit(items.filter((t) => t.id !== id));

export const toastStore = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },
  get: () => items,
  getServer: () => EMPTY,
};
