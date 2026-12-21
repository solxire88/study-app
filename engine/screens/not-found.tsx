// LOCKED (engine zone). 404.
import Link from "next/link";
import { Button } from "@/engine/ui/button";

export function NotFoundScreen() {
  return (
    <div className="mx-auto max-w-[560px] px-5 py-20 text-center">
      <p className="font-mono text-[13px] text-muted-foreground">404</p>
      <h1 className="mt-2 text-[1.5rem] font-bold tracking-[-0.02em]">Page not found</h1>
      <p className="mt-2 text-[14px] text-muted-foreground">This page does not exist in this module.</p>
      <Button asChild className="mt-6">
        <Link href="/">Back to all chapters</Link>
      </Button>
    </div>
  );
}
