"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { BRAND_LOGO, BRAND_NAME, PLATFORM_NAME } from "@/lib/branding";

/** Loading screen stays for ~3.6s, then fades out (tap anywhere to skip). */
const SHOW_MS = 3600;
const FADE_MS = 500;

/** Subject cards that orbit the logo (user's own icon art). */
const ORBIT = [
  { src: "/icons/physics.png", wide: true },
  { src: "/icons/computer.png" },
  { src: "/icons/chemistry.png", wide: true },
  { src: "/icons/sport.png" },
  { src: "/icons/biology.png", wide: true },
  { src: "/icons/pe.png" },
  { src: "/icons/math.png", wide: true },
  { src: "/icons/english.png", wide: true },
] as const;

/** Tiny twinkling stars in the background (x / y in %, size in px). */
const STARS = [
  { x: 12, y: 14, s: 3 }, { x: 82, y: 10, s: 4 }, { x: 92, y: 36, s: 3 },
  { x: 6, y: 52, s: 4 }, { x: 24, y: 78, s: 3 }, { x: 74, y: 70, s: 3 },
  { x: 50, y: 6, s: 3 }, { x: 36, y: 30, s: 2 }, { x: 64, y: 24, s: 2 },
] as const;

const TIPS = [
  "Classroom taiyaar ho raha hai…",
  "Live classes sync ho rahi hain…",
  "Notes & DPP load ho rahe hain…",
  "Bas ho gaya, chalo shuru karein!",
];

const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/** App opening screen: gradient stage, orbiting subject cards, logo ring, progress. Tap to skip. */
export function Splash() {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");
  const [pct, setPct] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / SHOW_MS);
      setPct(Math.round(easeInOutCubic(p) * 100));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    const t1 = setTimeout(() => setPhase("out"), SHOW_MS);
    return () => { cancelAnimationFrame(raf.current); clearTimeout(t1); };
  }, []);

  useEffect(() => {
    if (phase !== "out") return;
    const t2 = setTimeout(() => setPhase("gone"), FADE_MS);
    return () => clearTimeout(t2);
  }, [phase]);

  if (phase === "gone") return null;
  const out = phase === "out";
  const tip = TIPS[Math.min(TIPS.length - 1, Math.floor((pct / 100) * TIPS.length))];
  const R = 128; // orbit radius (px)
  const C = 160; // centre of the 320px stage

  return (
    <div
      role="status"
      aria-label={`${PLATFORM_NAME} is loading`}
      onClick={() => setPhase((p) => (p === "in" ? "out" : p))}
      className="fixed inset-0 z-[300] flex flex-col items-center overflow-hidden text-white"
      style={{
        background: "radial-gradient(120% 80% at 50% 0%, #4B3DC4 0%, #2A2080 38%, #130F3F 100%)",
        opacity: out ? 0 : 1,
        transition: `opacity ${FADE_MS}ms ease`,
        pointerEvents: out ? "none" : "auto",
      }}
    >
      {/* grid + glows */}
      <div aria-hidden className="absolute inset-0 opacity-[0.12]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.7) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.7) 1px,transparent 1px)", backgroundSize: "34px 34px", maskImage: "radial-gradient(70% 55% at 50% 40%,#000,transparent)" }} />
      <div aria-hidden className="ac-sp3-drift absolute -left-24 top-1/3 h-72 w-72 rounded-full bg-[#7C6CFF]/35 blur-3xl" />
      <div aria-hidden className="ac-sp3-drift absolute -right-24 bottom-1/4 h-72 w-72 rounded-full bg-[#FFD60A]/20 blur-3xl" style={{ animationDelay: "-3s" }} />

      {/* twinkling stars */}
      {STARS.map((s, i) => (
        <span
          key={i}
          aria-hidden
          className="ac-sp3-twinkle absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${(i * 0.37) % 2.2}s` }}
        />
      ))}

      <div
        className="relative z-10 flex w-full flex-1 flex-col items-center justify-center px-5 pb-28 pt-8"
        style={{ transform: out ? "scale(1.06)" : "scale(1)", transition: `transform ${FADE_MS}ms ease` }}
      >
        {/* orbit stage */}
        <div className="relative h-[320px] w-[320px] max-w-full">
          <div aria-hidden className="ac-sp2-orbit absolute inset-[22px] rounded-full border border-dashed border-white/20" />
          <div aria-hidden className="absolute inset-[58px] rounded-full border border-white/10" />

          {/* cards slowly circle the logo; each one counter-rotates so the icon stays upright */}
          <div className="ac-sp3-spin absolute inset-0">
            {ORBIT.map((o, i) => {
              const ang = (i / ORBIT.length) * Math.PI * 2 - Math.PI / 2;
              const x = C + Math.cos(ang) * R, y = C + Math.sin(ang) * R;
              const w = o.wide ? 70 : 54;
              const fly = { "--dx": `${C - x}px`, "--dy": `${C - y}px`, animationDelay: `${0.25 + i * 0.12}s` } as CSSProperties;
              return (
                <span key={o.src} className="ac-sp3-in absolute block" style={{ left: x - w / 2, top: y - 27, width: w, height: 54, ...fly }}>
                  <span className="ac-sp3-unspin block h-full w-full">
                    <span
                      className="ac-sp3-bob flex h-full w-full items-center justify-center rounded-2xl bg-white p-1.5 shadow-lg shadow-black/30 ring-1 ring-white/60"
                      style={{ animationDelay: `${i * 0.2}s` }}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={o.src} alt="" draggable={false} className="max-h-full max-w-full object-contain" />
                    </span>
                  </span>
                </span>
              );
            })}
          </div>

          {/* logo */}
          <div className="absolute inset-0 flex items-center justify-center">
          <div className="ac-sp3-pop relative h-[132px] w-[132px]">
            {/* ripple rings */}
            <span aria-hidden className="ac-sp3-ripple absolute inset-0 rounded-full border-2 border-[#B9B0FF]/60" />
            <span aria-hidden className="ac-sp3-ripple absolute inset-0 rounded-full border-2 border-[#FFD60A]/50" style={{ animationDelay: "1.2s" }} />
            <div className="ac-sp2-pulse absolute -inset-5 rounded-full bg-[#7C6CFF]/40 blur-2xl" />
            <div className="ac-sp3-ring absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 0deg,#7C6CFF,#FFD60A,#12A37F,#7C6CFF)" }} />
            <div className="absolute inset-[5px] overflow-hidden rounded-full bg-[#130F3F] p-[3px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BRAND_LOGO} alt={BRAND_NAME} className="h-full w-full rounded-full object-cover" />
            </div>
          </div>
          </div>
        </div>

        <h1 className="ac-sp-rise mt-2 whitespace-nowrap text-center font-extrabold" style={{ animationDelay: "0.9s", fontSize: "clamp(26px, 8.2vw, 44px)", letterSpacing: "0.05em", lineHeight: 1.1 }}>
          <span className="ac-sp3-title">PHYSICS WALLAH</span>
        </h1>
        <p className="ac-sp-rise mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-[14px] font-medium text-white/80 ring-1 ring-white/15" style={{ animationDelay: "1.2s" }}>
          <span className="h-1.5 w-1.5 rounded-full bg-[#FFD60A]" /> By <b className="font-extrabold text-white">{BRAND_NAME}</b>
        </p>
      </div>

      {/* progress */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-8 pb-[calc(30px+env(safe-area-inset-bottom,0px))]">
        <div className="flex w-full max-w-[300px] items-end justify-between text-[12px] font-semibold text-white/75">
          <span key={tip} className="ac-sp-rise">{tip}</span>
          <span className="tabular-nums text-white">{pct}%</span>
        </div>
        <div className="relative h-[6px] w-full max-w-[300px] overflow-hidden rounded-full bg-white/15">
          <div className="relative h-full overflow-hidden rounded-full" style={{ width: `${pct}%`, background: "linear-gradient(90deg,#7C6CFF,#FFD60A)", boxShadow: "0 0 12px rgba(255,214,10,.6)" }}>
            <span aria-hidden className="ac-sp3-shine absolute inset-y-0 w-10 bg-white/60 blur-[3px]" />
          </div>
        </div>
        <p className="mt-1 text-[10.5px] tracking-widest text-white/40">TAP TO SKIP</p>
      </div>
    </div>
  );
}
