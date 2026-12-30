"use client";

import { ArrowRight, BadgeCheck, CalendarDays, Check, Languages, Sparkles } from "lucide-react";
import { BRAND_LOGO } from "@/lib/branding";
import { Thumb } from "./ui";

export interface CatalogBatch {
  _id: string;
  name: string;
  byName: string;
  startDate?: string;
  endDate?: string;
  language?: string;
  previewImage?: string;
  feeTotal?: number;
  type?: string;
  slug?: string;
}

export function fmtDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

/** Batch card: banner, FREE ribbon, enrolled state, PW tag. */
export function BatchCard({
  batch,
  enrolled,
  onOpen,
  onEnroll,
}: {
  batch: CatalogBatch;
  enrolled: boolean;
  onOpen: () => void;
  onEnroll: () => void;
}) {
  return (
    <article className="ac-card ac-press group/card overflow-hidden">
      <button type="button" onClick={onOpen} className="group block w-full cursor-pointer text-left">
        <div className="relative aspect-[1.78] overflow-hidden bg-black/20">
          <Thumb src={batch.previewImage} alt={batch.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-[var(--ac-pw)] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-md ring-1 ring-white/25">
            <Sparkles className="h-3 w-3" /> PW
          </span>
          <span className="absolute right-3 top-3 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white shadow-md ring-1 ring-white/25">FREE</span>
          {enrolled && (
            <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-white shadow-md ring-1 ring-white/25">
              <BadgeCheck className="h-3.5 w-3.5" /> Enrolled
            </span>
          )}
        </div>
        <div className="space-y-3 px-4 pb-3 pt-3.5">
          <h3 className="ac-ink line-clamp-2 min-h-[2.7em] text-[16px] font-extrabold leading-snug">{batch.name}</h3>
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND_LOGO} alt="" draggable={false} className="h-6 w-6 rounded-full object-cover ring-2 ring-[var(--ac-pw)]/30" />
            <span className="ac-muted line-clamp-1 text-[12px] font-semibold">{batch.byName || "Physics Wallah"}</span>
          </div>
          <div className="ac-tile grid grid-cols-2 divide-x divide-[var(--ac-line)] rounded-xl py-2 text-[11.5px]">
            <span className="ac-ink flex items-center justify-center gap-1.5 px-2 font-bold"><Languages className="ac-accent h-3.5 w-3.5" /> {batch.language ?? "Hinglish"}</span>
            <span className="ac-ink flex items-center justify-center gap-1.5 px-2 font-bold"><CalendarDays className="ac-accent h-3.5 w-3.5" /> {batch.startDate ? fmtDate(batch.startDate) : "Soon"}</span>
          </div>
        </div>
      </button>
      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={enrolled ? onOpen : onEnroll}
          className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-extrabold transition active:scale-[0.98] ${enrolled ? "bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30" : "ac-btn bg-gradient-to-r from-[#4B3DC4] to-[#7C6CFF] shadow-md shadow-[#5A4BDA]/30"}`}
        >
          {enrolled ? <><Check className="h-4 w-4" /> Open course</> : <>Enroll now — Free <ArrowRight className="h-4 w-4" /></>}
        </button>
      </div>
    </article>
  );
}
