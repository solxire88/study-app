"use client";
// LOCKED (engine zone). Collapsible box used for Learning objectives / Prerequisites / TL;DR.
import { useState } from "react";
import { ChevronRight, CircleCheckBig, Clock, Zap } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/engine/ui/collapsible";
import { cn } from "@/engine/lib/utils";

const ICONS = { objectives: Clock, prerequisites: CircleCheckBig, tldr: Zap } as const;

export function InfoBox({
  title,
  kind,
  defaultOpen = false,
  children,
}: {
  title: string;
  kind: keyof typeof ICONS;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = ICONS[kind];
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="overflow-hidden rounded-[11px] border">
      <CollapsibleTrigger
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left text-[13.5px] font-semibold transition-colors duration-200",
          open ? "bg-accent-soft" : "hover:bg-subtle",
        )}
      >
        <Icon aria-hidden="true" className={cn("size-4 shrink-0", open ? "text-accent" : "text-muted-foreground")} />
        <span className="flex-1">{title}</span>
        <ChevronRight
          aria-hidden="true"
          className={cn("size-4 text-muted-foreground transition-transform duration-200 ease-out", open && "rotate-90")}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <div className="px-4 pt-2 pb-3.5 text-[13.5px]">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
