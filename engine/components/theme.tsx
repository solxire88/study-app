"use client";
// LOCKED (engine zone). Light/dark theme provider + toggle (next-themes, class strategy).
import { ThemeProvider as NextThemes, useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/engine/lib/utils";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemes>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle dark theme"
      title="Toggle dark theme"
      className={cn(
        "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[9px] border bg-background text-foreground/75 transition-colors hover:text-foreground dark:bg-muted",
        className,
      )}
    >
      <Sun className="size-[17px] dark:hidden" aria-hidden="true" />
      <Moon className="hidden size-[17px] dark:block" aria-hidden="true" />
    </button>
  );
}
