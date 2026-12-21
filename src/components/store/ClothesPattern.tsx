import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ICONS: Record<string, ReactNode> = {
  tshirt: <path {...S} d="M18 10l8-5h12l8 5 8 9-8 6-4-4v31H22V21l-4 4-8-6z" />,
  dress: <g {...S}><path d="M28.5 5q3.5 1.5 7 0v3q-3.5 1.5-7 0zM28.5 8c-1 3-4.5 5-5 8.5 0 2 1 3.5 1.5 5.5h14c.5-2 1.5-3.5 1.5-5.5-.5-3.5-4-5.5-5-8.5M25 22v3.5h14V22M25 25.5C22 36 17 47 15 58q8.5 3 17 1.5 8.5 1.5 17-1.5C47 47 42 36 39 25.5" /><path d="M30 10.5l-1 5M32 11v5M34 10.5l1 5M28 27l-1 5M32 27v5M36 27l1 5M37 37l1 22" /></g>,
  shirt: <g {...S}><path d="M20 8l8-3 4 6 4-6 8 3 10 12-7 5-3-3v32H20V22l-3 3-7-5z" /><path d="M32 11v40M30 20h4M30 30h4M30 40h4" /></g>,
  skirt: <path {...S} d="M22 10h20l2 6-2 0 10 36H12l10-36h-2z M22 16h20" />,
  pants: <path {...S} d="M20 8h24l4 50h-10l-6-34-6 34H16z M20 14h24" />,
  shorts: <path {...S} d="M16 14h32l4 28H36l-4-14-4 14H12z M16 20h32" />,
  bag: <g {...S}><path d="M14 24h36l-4 30H18z" /><path d="M24 24v-6a8 8 0 0116 0v6" /></g>,
  shoe: <path {...S} d="M8 44c0-10 4-24 6-28h10c2 6 8 10 16 12l12 4c4 1 4 10 0 12z M8 44h44" />,
  hanger: <g {...S}><path d="M32 18a5 5 0 115-5c0 3-5 4-5 9l24 18H8l24-18" /></g>,
  heart: <path {...S} d="M32 52S10 38 10 22a11 11 0 0122-3 11 11 0 0122 3c0 16-22 30-22 30z" />,
  blouse: <g {...S}><path d="M22 8c2 5 18 5 20 0l12 10-6 8-4-3v31H20V23l-4 3-6-8z" /><path d="M28 14l4 6 4-6" /></g>,
};

const ROW = ["tshirt", "heart", "dress", "hanger", "shirt", "bag", "skirt", "heart", "pants", "shoe", "blouse", "hanger", "shorts", "heart"];
const TONES = ["text-wine", "text-rose", "text-sky", "text-gold", "text-wine/70", "text-sky/80"];

export function ClothesIcon({ name, className }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

function Strip({ offset }: { offset: number }) {
  const items = [...ROW.slice(offset), ...ROW.slice(0, offset)];
  return (
    <div className="flex shrink-0 items-center gap-10 pr-10">
      {items.map((n, i) => (
        <ClothesIcon
          key={i}
          name={n}
          className={cn("h-12 w-12 shrink-0 sm:h-14 sm:w-14", TONES[(i + offset) % TONES.length], i % 2 ? "-rotate-6" : "rotate-6")}
        />
      ))}
    </div>
  );
}

/** Faixa ilustrada que só se move quando a pessoa rola a página. */
export function ClothesPattern({ reverse = false, offset = 0, className }: { reverse?: boolean; offset?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const shift = (window.scrollY * 0.35) % 800;
      el.style.transform = `translate3d(${reverse ? shift - 800 : -shift}px,0,0)`;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [reverse]);
  return (
    <div className={cn("overflow-hidden", className)} aria-hidden="true">
      <div ref={ref} className="flex w-max will-change-transform">
        <Strip offset={offset} />
        <Strip offset={offset} />
        <Strip offset={offset} />
        <Strip offset={offset} />
      </div>
    </div>
  );
}
