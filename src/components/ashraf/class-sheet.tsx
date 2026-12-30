"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Search, GraduationCap, Target, Sparkles, X, Atom, Stethoscope, RotateCcw, Lightbulb, Landmark, LayoutGrid, ChevronRight, type LucideIcon } from "lucide-react";
import { useApp } from "@/lib/store";
import { CLASS_OPTIONS, matchesClass, useClassChoice, type ClassOption } from "@/lib/classes";
import { useCatalog } from "@/lib/catalog";
import { BRAND_LOGO, PLATFORM_NAME } from "@/lib/branding";

const GROUP_META: Record<ClassOption["group"], { title: string; Icon: typeof GraduationCap }> = {
  School: { title: "School classes", Icon: GraduationCap },
  Competitive: { title: "Competitive exams", Icon: Target },
  Other: { title: "More programs", Icon: Sparkles },
};

/**
 * "Choose your class" lives inside the app: a sheet that opens from the top
 * class pill on any screen — no separate page, the learner stays where they are.
 */
export function ClassSheet() {
  const open = useApp((s) => s.classSheetOpen);
  const setOpen = useApp((s) => s.setClassSheetOpen);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, setOpen]);

  if (!mounted || !open) return null;
  return createPortal(<SheetBody onClose={() => setOpen(false)} />, document.body);
}

const OPT_ICON: Record<string, LucideIcon> = {
  jee: Atom, neet: Stethoscope, drop: RotateCcw, foundation: Lightbulb, gov: Landmark,
};
const FILTERS = [
  { id: "all", label: "All" },
  { id: "School", label: "School" },
  { id: "Competitive", label: "Competitive" },
  { id: "Other", label: "More" },
] as const;

function SheetBody({ onClose }: { onClose: () => void }) {
  const [selected, setSelected] = useClassChoice();
  const { batches } = useCatalog();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const o of CLASS_OPTIONS) m[o.id] = batches.filter((b) => matchesClass(b.name, o)).length;
    return m;
  }, [batches]);

  const q = query.trim().toLowerCase();
  const visible = CLASS_OPTIONS.filter((o) => (!q || `${o.label} ${o.sub}`.toLowerCase().includes(q)) && (filter === "all" || o.group === filter));
  const groups = (["School", "Competitive", "Other"] as const)
    .map((g) => ({ g, items: visible.filter((o) => o.group === g) }))
    .filter((x) => x.items.length > 0);

  const pick = (id: string) => { setSelected(id); onClose(); };
  const current = CLASS_OPTIONS.find((o) => o.id === selected);

  return (
    <div className="ac-fade fixed inset-0 z-[95] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Choose your class">
      <div className="absolute inset-0 bg-[#07051c]/65 backdrop-blur-sm" onClick={onClose} />
      <div
        className="ac-sheet-c relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[30px] shadow-[0_-12px_60px_rgba(20,10,80,.45)] sm:rounded-[30px]"
        style={{ background: "var(--ac-page)", color: "var(--ac-ink)" }}
      >
        {/* header */}
        <div className="relative shrink-0 overflow-hidden px-5 pb-5 pt-3" style={{ background: "linear-gradient(135deg,#2E2392 0%,#4B3DC4 55%,#6A5BEA 100%)" }}>
          <div className="pointer-events-none absolute -right-10 -top-14 h-44 w-44 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-16 left-24 h-36 w-36 rounded-full bg-[#FFD60A]/15" />
          <div className="relative mx-auto mb-3 h-1 w-10 rounded-full bg-white/35 sm:hidden" />
          <div className="relative flex items-center gap-3.5">
            <span className="relative shrink-0">
              <span className="absolute -inset-[3px] rounded-full" style={{ background: "conic-gradient(#FFD60A,#7C6CFF,#FFD60A)" }} />
              <img src={BRAND_LOGO} alt="" className="relative h-[52px] w-[52px] rounded-full object-cover ring-2 ring-[#3D2FB5]" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <h2 className="text-[19px] font-extrabold tracking-tight text-white">Choose your class</h2>
              <p className="mt-0.5 text-[12.5px] text-white/75">{PLATFORM_NAME} · us class ke saare batches Home par dikhenge</p>
            </div>
            <button onClick={onClose} aria-label="Close" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 active:scale-95"><X className="h-5 w-5" /></button>
          </div>
          {current && (
            <div className="relative mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-semibold text-white">
              <Check className="h-3.5 w-3.5 text-[#FFD60A]" strokeWidth={3} /> Selected: {current.label}
            </div>
          )}
        </div>

        {/* search + filters */}
        <div className="shrink-0 space-y-3 px-5 pb-3 pt-4">
          <label className="ac-card flex h-12 items-center gap-2.5 px-3.5 focus-within:ring-2 focus-within:ring-[#5A4BDA]/40">
            <Search className="ac-muted h-[18px] w-[18px]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search class, JEE, NEET…" className="w-full bg-transparent text-sm outline-none placeholder:opacity-60" />
            {query && <button onClick={() => setQuery("")} aria-label="Clear" className="ac-muted cursor-pointer"><X className="h-4 w-4" /></button>}
          </label>
          <div className="ac-no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-bold transition active:scale-95 ${filter === f.id ? "bg-[#5A4BDA] text-white shadow-md shadow-[#5A4BDA]/30" : "ac-card ac-muted"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* list */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 pb-5 pt-1">
          {groups.map(({ g, items }) => {
            const { title, Icon } = GROUP_META[g];
            return (
              <section key={g} className="space-y-2.5">
                <h3 className="ac-muted flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-[0.12em]"><Icon className="h-4 w-4" /> {title}</h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {items.map((o) => {
                    const on = selected === o.id;
                    const OptIcon = OPT_ICON[o.id];
                    return (
                      <button
                        key={o.id}
                        onClick={() => pick(o.id)}
                        aria-pressed={on}
                        className={`group relative flex cursor-pointer flex-col rounded-[20px] border p-3.5 text-left transition active:scale-[0.97] ${on ? "border-transparent text-white shadow-lg shadow-[#5A4BDA]/35" : "ac-card hover:border-[#5A4BDA]/50"}`}
                        style={on ? { background: "linear-gradient(135deg,#3D2FB5,#6A5BEA)" } : undefined}
                      >
                        <span className="flex items-start justify-between">
                          <span
                            className="flex h-10 w-10 items-center justify-center rounded-xl"
                            style={on ? { background: "rgba(255,255,255,.2)", color: "#fff" } : { background: "var(--ac-circle)", color: "var(--ac-accent)" }}
                          >
                            {OptIcon ? <OptIcon className="h-5 w-5" strokeWidth={2.2} /> : <span className="text-[15px] font-black">{o.label.replace(/\D/g, "")}</span>}
                          </span>
                          {on && <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFD60A] text-[#1A1405]"><Check className="h-3.5 w-3.5" strokeWidth={3.5} /></span>}
                        </span>
                        <p className="mt-3 text-[16.5px] font-extrabold leading-tight">{o.label}</p>
                        <p className={`mt-0.5 line-clamp-1 text-[11.5px] ${on ? "text-white/75" : "ac-muted"}`}>{o.sub}</p>
                        <span className={`mt-2.5 inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${on ? "bg-white/20 text-white" : "bg-[#5A4BDA]/10 text-[#5A4BDA]"}`} style={on ? undefined : { color: "var(--ac-accent)" }}>
                          {batches.length ? `${counts[o.id] ?? 0} batches` : "…"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
          {groups.length === 0 && <p className="ac-muted py-8 text-center text-sm">Koi class nahi mili.</p>}
        </div>

        {/* footer */}
        <div className="shrink-0 border-t p-4 pb-[calc(16px+env(safe-area-inset-bottom,0px))]" style={{ borderColor: "var(--ac-line)", background: "var(--ac-card)" }}>
          <button
            onClick={() => pick("all")}
            className={`flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-extrabold transition active:scale-[0.98] ${selected === "all" ? "bg-[#5A4BDA] text-white shadow-md shadow-[#5A4BDA]/30" : "bg-[#5A4BDA]/10"}`}
            style={selected === "all" ? undefined : { color: "var(--ac-accent)" }}
          >
            <LayoutGrid className="h-4 w-4" /> Show all batches (no class filter) <ChevronRight className="h-4 w-4 opacity-70" />
          </button>
        </div>
      </div>
    </div>
  );
}
