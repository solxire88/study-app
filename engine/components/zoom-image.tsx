"use client";
// LOCKED (engine zone). Content images: click (or Enter) opens the picture in a full-screen viewer.
// The viewer is a native <dialog>: focus stays inside, Escape closes it and focus returns to the picture.
// Left as plain images: decorative (alt=""), inside a link (data-no-zoom, see rehype-zoomable-images.ts), or under 48px.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/engine/lib/utils";

const MIN_NATURAL = 48;
const MAX_UPSCALE = 4;
const CLOSE_MS = 180;

type ImgProps = React.ComponentProps<"img"> & { "data-no-zoom"?: string };

export function ZoomImage({ "data-no-zoom": noZoom, className, alt, ...props }: ImgProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [tiny, setTiny] = useState(false);
  const [open, setOpen] = useState(false);

  const measure = useCallback(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setTiny(img.naturalWidth < MIN_NATURAL && img.naturalHeight < MIN_NATURAL);
  }, []);
  // The picture may have loaded before React attached onLoad.
  useEffect(measure, [measure]);

  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus({ preventScroll: true });
  }, []);

  // eslint-disable-next-line @next/next/no-img-element
  const image = <img loading="lazy" decoding="async" {...props} ref={imgRef} alt={alt ?? ""} onLoad={measure} className={cn(className)} />;
  if (noZoom !== undefined || !alt || !props.src || tiny) return image;

  return (
    <>
      {/* The button fills the row so the image keeps its own size and margins; only the image itself reacts to the pointer. */}
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Enlarge image: ${alt}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="pointer-events-none block w-full text-left outline-none [&>img]:pointer-events-auto [&>img]:cursor-zoom-in focus-visible:[&>img]:outline-2 focus-visible:[&>img]:outline-offset-2 focus-visible:[&>img]:outline-accent"
      >
        {image}
      </button>
      {open ? createPortal(<Viewer src={String(props.src)} alt={alt} onClose={close} />, document.body) : null}
    </>
  );
}

function Viewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [full, setFull] = useState(false);
  const [closing, setClosing] = useState(false);
  /** Point of the picture (0 to 1) to keep in the middle after zooming in. */
  const focusPoint = useRef({ x: 0.5, y: 0.5 });

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const root = document.documentElement;
    const scrollbar = window.innerWidth - root.clientWidth;
    const before = { overflow: root.style.overflow, padding: document.body.style.paddingRight };
    root.style.overflow = "hidden";
    if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
    if (!dialog.open) dialog.showModal();
    closeRef.current?.focus();

    const el = stageRef.current!;
    // offsetWidth, not clientWidth: the scrollbars of the 100% view must not change the fitted size.
    const update = () => setStage({ w: el.offsetWidth, h: el.offsetHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (dialog.open) dialog.close();
      root.style.overflow = before.overflow;
      document.body.style.paddingRight = before.padding;
    };
  }, []);

  const close = useCallback(() => setClosing(true), []);
  useEffect(() => {
    if (!closing) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = window.setTimeout(onClose, reduced ? 0 : CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [closing, onClose]);

  const scale = natural && stage.w ? Math.min(stage.w / natural.w, stage.h / natural.h, MAX_UPSCALE) : 0;
  const canZoom = scale > 0 && scale < 0.99;
  const shownFull = full && canZoom;
  const size = natural && scale ? (shownFull ? { width: natural.w, height: natural.h } : { width: natural.w * scale, height: natural.h * scale }) : null;

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el || !shownFull) return;
    el.scrollLeft = focusPoint.current.x * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = focusPoint.current.y * el.scrollHeight - el.clientHeight / 2;
  }, [shownFull]);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    // A keyboard "click" has no position: zoom to the middle.
    focusPoint.current = e.detail === 0 ? { x: 0.5, y: 0.5 } : { x: (e.clientX - box.left) / box.width, y: (e.clientY - box.top) / box.height };
    setFull(!shownFull);
  };

  // eslint-disable-next-line @next/next/no-img-element
  const picture = (
    <img
      src={src}
      alt={alt}
      ref={(img) => {
        if (img?.complete && img.naturalWidth && !natural) setNatural({ w: img.naturalWidth, h: img.naturalHeight });
      }}
      onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
      className="block size-full max-w-none object-contain"
    />
  );
  const frame = cn("m-auto block shrink-0", closing ? "animate-zoom-out" : "animate-zoom-in", !size && "invisible");

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-label={`Image: ${alt}`}
      data-print-hide
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      // Chrome closes the dialog itself on a second Escape. (Ignored when the dialog is open again: React strict mode.)
      onClose={() => {
        if (!dialogRef.current?.open) onClose();
      }}
      // Clicks here must not reach the React parents of the picture.
      onClick={(e) => {
        e.stopPropagation();
        if (!(e.target as HTMLElement).closest("button, figcaption")) close();
      }}
      className={cn(
        "fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-background/95 p-0 text-foreground outline-none backdrop:bg-transparent",
        closing ? "animate-lightbox-out" : "animate-lightbox-in",
      )}
    >
      <figure className="flex size-full flex-col">
        <div className="flex shrink-0 justify-end p-2">
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="Close"
            title="Close (Esc)"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-[9px] border bg-background text-foreground/75 transition-colors hover:text-foreground"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div ref={stageRef} className="mx-3 flex min-h-0 flex-1 overflow-auto sm:mx-6">
          {canZoom ? (
            <button
              type="button"
              onClick={toggle}
              aria-pressed={shownFull}
              aria-label={shownFull ? "Fit image to screen" : "Show image at full size"}
              style={size ?? undefined}
              className={cn(frame, shownFull ? "cursor-zoom-out" : "cursor-zoom-in")}
            >
              {picture}
            </button>
          ) : (
            <div style={size ?? undefined} className={frame}>
              {picture}
            </div>
          )}
        </div>
        <figcaption className="max-h-[20dvh] shrink-0 overflow-y-auto px-5 py-3 text-center text-[13.5px] text-muted-foreground">{alt}</figcaption>
      </figure>
    </dialog>
  );
}
