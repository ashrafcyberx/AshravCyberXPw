"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * Swipeable slide row that advances by itself, loops back to the start and
 * waits while the learner is touching / hovering it. Works for banners and cards.
 */
export function Carousel({
  items,
  itemClass,
  interval = 3500,
  dots = false,
  arrows = false,
}: {
  items: React.ReactNode[];
  /** width classes for one slide, e.g. "w-[92%] md:w-[48%]" */
  itemClass: string;
  interval?: number;
  dots?: boolean;
  arrows?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pausedUntil = useRef(0);
  const hover = useRef(false);
  const animating = useRef(false);
  const current = useRef(0);
  const [index, setIndex] = useState(0);
  const [pages, setPages] = useState(items.length);
  const n = items.length;

  const atEnd = (el: HTMLElement) => el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;

  const goTo = useCallback((i: number) => {
    const el = ref.current;
    const kid = el?.children[i] as HTMLElement | undefined;
    if (!el || !kid || animating.current) return;
    const first = el.children[0] as HTMLElement;
    const from = el.scrollLeft;
    const to = Math.min(kid.offsetLeft - first.offsetLeft, el.scrollWidth - el.clientWidth);
    const t0 = performance.now();
    const dur = 520;
    animating.current = true;
    el.style.scrollSnapType = "none"; // snapping would fight the animation
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      el.scrollLeft = from + (to - from) * (1 - Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(step);
      else { animating.current = false; el.style.scrollSnapType = ""; }
    };
    requestAnimationFrame(step);
  }, []);

  const onScroll = () => {
    const el = ref.current;
    if (!el || n === 0) return;
    let best = 0;
    if (atEnd(el)) best = n - 1;
    else {
      const first = el.children[0] as HTMLElement;
      let dist = Infinity;
      Array.from(el.children).forEach((c, i) => {
        const d = Math.abs((c as HTMLElement).offsetLeft - first.offsetLeft - el.scrollLeft);
        if (d < dist) { dist = d; best = i; }
      });
    }
    current.current = best;
    setIndex(best);
  };

  // Count real stop-points so dots match what you can reach on wide screens.
  useEffect(() => {
    const measure = () => {
      const el = ref.current;
      if (!el || n === 0) return;
      const first = el.children[0] as HTMLElement | undefined;
      if (!first) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (maxScroll <= 4) { setPages(1); return; }
      const step = (el.children[1] as HTMLElement | undefined)?.offsetLeft ?? first.offsetWidth;
      const stride = Math.max(1, step - first.offsetLeft);
      setPages(Math.min(n, Math.max(1, Math.ceil(maxScroll / stride - 0.01) + 1)));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [n]);

  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => {
      const el = ref.current;
      if (!el || hover.current || Date.now() < pausedUntil.current || document.hidden) return;
      if (el.scrollWidth <= el.clientWidth + 4) return;
      goTo(atEnd(el) || current.current >= n - 1 ? 0 : current.current + 1);
    }, interval);
    return () => clearInterval(t);
  }, [n, interval, goTo]);

  const pause = () => { pausedUntil.current = Date.now() + 6000; };
  const step = (dir: 1 | -1) => {
    pause();
    const el = ref.current;
    if (!el) return;
    const next = dir === 1 ? (atEnd(el) ? 0 : Math.min(n - 1, current.current + 1)) : Math.max(0, current.current - 1);
    goTo(next);
  };

  return (
    <div className="relative" onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
      <div
        ref={ref}
        onScroll={onScroll}
        onTouchStart={pause}
        onMouseDown={pause}
        onWheel={pause}
        className="ac-no-scrollbar relative flex snap-x snap-mandatory items-start gap-3 overflow-x-auto scroll-smooth"
        style={{ scrollBehavior: "auto" }}
      >
        {items.map((it, i) => (
          <div key={i} className={`shrink-0 snap-start ${itemClass}`}>{it}</div>
        ))}
      </div>
      {arrows && n > 1 && (
        <>
          <button onClick={() => step(-1)} aria-label="Previous" className="absolute left-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#3D2FB5] shadow-lg backdrop-blur transition hover:bg-white md:flex">
            <ChevronLeft className="h-5 w-5" strokeWidth={2.8} />
          </button>
          <button onClick={() => step(1)} aria-label="Next" className="absolute right-2 top-1/2 hidden h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#3D2FB5] shadow-lg backdrop-blur transition hover:bg-white md:flex">
            <ChevronRight className="h-5 w-5" strokeWidth={2.8} />
          </button>
        </>
      )}
      {dots && pages > 1 && (
        <div className="mt-3.5 flex justify-center gap-2">
          {Array.from({ length: pages }).map((_, i) => (
            <button
              key={i}
              aria-label={`Slide ${i + 1}`}
              onClick={() => { pause(); goTo(i); }}
              className={`h-2.5 cursor-pointer rounded-full transition-all ${i === Math.min(index, pages - 1) ? "w-7 bg-[#5A4BDA]" : "w-2.5 bg-[#5A4BDA]/25"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
