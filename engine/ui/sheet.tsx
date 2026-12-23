"use client";
// LOCKED (engine zone). shadcn/ui Sheet (Radix Dialog) — used for the mobile navigation drawer.
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/engine/lib/utils";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;
export const SheetTitle = Dialog.Title;

export function SheetContent({ className, children, ...props }: React.ComponentProps<typeof Dialog.Content>) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-overlay-out data-[state=open]:animate-overlay-in" />
      <Dialog.Content
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[86%] max-w-80 flex-col border-r bg-sidebar shadow-lg outline-none data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in",
          className,
        )}
        aria-describedby={undefined}
        {...props}
      >
        {children}
        <Dialog.Close
          className="absolute top-1.5 right-1.5 inline-flex size-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
          data-sheet-close
          aria-label="Close navigation"
        >
          <X className="size-5" />
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
