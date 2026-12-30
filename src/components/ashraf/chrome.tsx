"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Home, BookOpen, LayoutGrid, Radio, Send, ChevronDown, Menu, X, Trophy, Info, Code2, GraduationCap } from "lucide-react";
import { useApp, type ViewName } from "@/lib/store";
import { BRAND_LOGO, BRAND_NAME, PLATFORM_NAME, TELEGRAM_URL } from "@/lib/branding";
import { getClassOption, useClassChoice, useEnrolledIds } from "@/lib/classes";
import { ThemeToggle } from "./theme-toggle";

const NAV: { view: ViewName; label: string }[] = [
  { view: "home", label: "Home" },
  { view: "enrolled", label: "My Course" },
  { view: "courses", label: "All Courses" },
  { view: "live", label: "Live" },
  { view: "leaderboard", label: "Leaderboard" },
  { view: "developer", label: "Developer" },
];

/** Top bar: logo + class picker pill (opens the in-page class sheet), desktop links. */
export function AppHeader() {
  const { navigate, view, setClassSheetOpen } = useApp();
  const [open, setOpen] = useState(false);
  const [cls] = useClassChoice();
  const opt = getClassOption(cls);
  const enrolled = useEnrolledIds().length;

  return (
    <header className="ac-head sticky top-0 z-40 border-b backdrop-blur-lg" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-3 sm:px-6 lg:px-8">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="ac-ink flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl active:bg-white/10 md:hidden">
          <Menu className="h-7 w-7" />
        </button>

        {/* Logo + class picker: the class sheet opens right here, no page change */}
        <button
          onClick={() => setClassSheetOpen(true)}
          aria-label="Choose class"
          className="ac-card flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl py-1.5 pl-2 pr-3 text-left transition active:scale-[0.98]"
        >
          <img src={BRAND_LOGO} alt={BRAND_NAME} className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white/40" />
          <span className="min-w-0 leading-tight">
            <span className="ac-ink block truncate text-[15px] font-bold">{opt ? opt.label : "Select class"}</span>
            <span className="ac-muted block truncate text-xs">{PLATFORM_NAME}</span>
          </span>
          <ChevronDown className="ac-muted h-5 w-5 shrink-0" />
        </button>

        <ThemeToggle className="ac-ink ml-auto active:bg-white/10 md:hidden" />

        <nav className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.map((l) => (
            <button
              key={l.view}
              onClick={() => navigate({ view: l.view })}
              className={`relative cursor-pointer rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${view === l.view ? "bg-white/20 ac-ink shadow-[inset_0_-2.5px_0_#FFD60A]" : "ac-muted hover:bg-white/10 hover:text-current"}`}
            >
              {l.label}
              {l.view === "enrolled" && enrolled > 0 && (
                <span className="ml-1.5 rounded-full bg-[#FFD60A] px-1.5 text-[10px] font-extrabold text-[#1A1405]">{enrolled}</span>
              )}
            </button>
          ))}
          <ThemeToggle className="ac-ink ml-1 hover:bg-white/10" />
          <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="ac-btn ml-1 flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold">
            <Send className="h-4 w-4" /> Telegram
          </a>
        </nav>
      </div>

      {open && <Drawer onClose={() => setOpen(false)} />}
    </header>
  );
}

function Drawer({ onClose }: { onClose: () => void }) {
  const { navigate, setClassSheetOpen } = useApp();
  const go = (v: ViewName) => { onClose(); navigate({ view: v }); };
  const items = [
    { v: "home", label: "Home", Icon: Home },
    { v: "enrolled", label: "My Course", Icon: BookOpen },
    { v: "courses", label: "All Courses", Icon: LayoutGrid },
    { v: "live", label: "Live & Schedule", Icon: Radio },
    { v: "leaderboard", label: "Leaderboard", Icon: Trophy },
    { v: "developer", label: "Developer Info", Icon: Code2 },
    { v: "about", label: "About", Icon: Info },
  ] as const;
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  if (!mounted) return null;
  // Rendered on <body>: the sticky header has backdrop-filter, which would trap a fixed child inside it.
  return createPortal(
    <div className="fixed inset-0 z-[90] md:hidden" role="dialog" aria-modal="true">
      <div className="ac-fade absolute inset-0 bg-[#10092e]/60" onClick={onClose} />
      <aside className="absolute inset-y-0 left-0 flex w-[84%] max-w-xs flex-col rounded-r-3xl bg-white p-4 text-[#16142E] shadow-2xl" style={{ animation: "ac-fade .2s ease" }}>
        <div className="ac-hero-grad -mx-1 mb-4 flex items-center gap-3 rounded-2xl p-3.5 text-white">
          <img src={BRAND_LOGO} alt={BRAND_NAME} className="h-12 w-12 rounded-full object-cover ring-2 ring-white/50" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-base font-extrabold">{PLATFORM_NAME}</p>
            <p className="truncate text-xs text-white/80">by {BRAND_NAME}</p>
          </div>
          <button onClick={onClose} aria-label="Close menu" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/15"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          <button onClick={() => { onClose(); setClassSheetOpen(true); }} className="mb-1 flex cursor-pointer items-center gap-3 rounded-xl bg-[#ECE9FF] px-3 py-3 text-left text-[15px] font-bold text-[#3D2FB5]">
            <GraduationCap className="h-5 w-5" /> Choose class
          </button>
          {items.map(({ v, label, Icon }) => (
            <button key={v} onClick={() => go(v)} className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-3 text-left text-[15px] font-semibold active:bg-[#ECE9FF]">
              <Icon className="h-5 w-5 text-[#5A4BDA]" /> {label}
            </button>
          ))}
        </nav>
        <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 rounded-xl bg-[#5A4BDA] py-3 text-sm font-extrabold text-white">
          <Send className="h-4 w-4" /> Join {BRAND_NAME} on Telegram
        </a>
      </aside>
    </div>,
    document.body
  );
}

/** Mobile floating dock: dark pill, a lamp bar that slides to the active tab and lights it with a soft beam. */
export function BottomNav() {
  const { navigate, view } = useApp();
  const enrolled = useEnrolledIds().length;
  const items = [
    { v: "home", label: "Home", Icon: Home, badge: 0 },
    { v: "enrolled", label: "My Course", Icon: BookOpen, badge: enrolled },
    { v: "courses", label: "All Courses", Icon: LayoutGrid, badge: 0 },
    { v: "live", label: "Live", Icon: Radio, badge: 0 },
    { v: "developer", label: "Developer", Icon: Code2, badge: 0 },
  ] as const;
  const idx = Math.max(0, items.findIndex((i) => i.v === view));
  const n = items.length;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 md:hidden" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>
      <nav aria-label="Main" className="ac-dock pointer-events-auto relative w-full max-w-[420px]">
        {/* lamp + beam slide to the active tab */}
        <span aria-hidden className="ac-dock-lamp" style={{ width: `${100 / n}%`, transform: `translateX(${idx * 100}%)` }}>
          <span className="ac-dock-bar" />
          <span className="ac-dock-beam" />
        </span>
        <div className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
          {items.map(({ v, label, Icon, badge }, i) => {
            const active = i === idx && items[idx].v === view;
            return (
              <button
                key={v}
                onClick={() => navigate({ view: v })}
                aria-label={label}
                aria-current={active ? "page" : undefined}
                className="relative flex h-[62px] cursor-pointer flex-col items-center justify-center gap-0.5"
              >
                <span className="relative">
                  <Icon className={`h-[23px] w-[23px] transition-all duration-300 ${active ? "scale-110 text-white drop-shadow-[0_0_8px_rgba(255,255,255,.55)]" : "text-white/40"}`} strokeWidth={active ? 2.4 : 2} />
                  {badge > 0 && <span className="absolute -right-2.5 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FFD60A] px-1 text-[10px] font-extrabold text-[#1A1405]">{badge}</span>}
                </span>
                <span className={`text-[9.5px] font-bold tracking-wide transition-all duration-300 ${active ? "text-white opacity-100" : "text-white/0 opacity-0"}`}>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
