import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const ICONS: Record<string, ReactNode> = {
  tshirt: <path {...S} d="M18 10l8-5h12l8 5 8 9-8 6-4-4v31H22V21l-4 4-8-6z" />,
  dress: <g {...S}><path d="M25 7Q32 13 39 7l3 4c6-3 12 0 13 5 1 5-2 9-7 10l-5-4v9c4 6 8 14 9 23Q32 60 12 54c1-9 5-17 9-23v-9l-5 4c-5-1-8-5-7-10 1-5 7-8 13-5z" /><path d="M21 31q11 4 22 0M16 13q4 5 2 11M48 13q-4 5-2 11M26 35q-3 10-2 20M38 35q3 10 2 20" /></g>,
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
