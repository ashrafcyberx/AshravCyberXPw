"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DEFAULT_THUMBNAIL } from "@/lib/branding";

/** Header with back arrow + centred title. */
export function BackHeader({
  title,
  onBack,
  right,
  logo,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
  logo?: string;
}) {
  return (
    <header className="ac-head sticky top-0 z-40 border-b backdrop-blur-md" style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}>
      <div className="relative mx-auto flex h-14 max-w-3xl items-center px-2 lg:max-w-6xl">
        <button onClick={onBack} aria-label="Go back" className="ac-ink z-10 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full active:bg-white/15">
          <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
        </button>
        <div className="pointer-events-none absolute inset-x-12 flex items-center justify-center gap-2">
          {logo && <img src={logo} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-white/40" />}
          <h1 className="ac-ink truncate text-[16px] font-extrabold tracking-tight sm:text-[17px]">{title}</h1>
        </div>
        <div className="z-10 ml-auto flex items-center">{right}</div>
      </div>
    </header>
  );
}

/** Local icons (public/icons). */
export const ICONS = {
  lecture: "/icons/lecture.png",
  teacher: "/icons/teacher.png",
  notes: "/icons/notes.png",
  link: "/icons/link.png",
  bookOpen: "/icons/book-open.png",
  bookRed: "/icons/book-red.png",
  megaphone: "/icons/megaphone.png",
  live: "/icons/live.png",
  physics: "/icons/physics.png",
  chemistry: "/icons/chemistry.png",
  biology: "/icons/biology.png",
  english: "/icons/english.png",
  computer: "/icons/computer.png",
  sport: "/icons/sport.png",
  pe: "/icons/pe.png",
  math: "/icons/math.png",
  folder: "/icons/folder.png",
  folderDownload: "/icons/folder-download.png",
  folderImage: "/icons/folder-image.png",
} as const;

/** Picks a local icon from a folder / subject name. */
const WIDE_ICONS = /\/icons\/(physics|chemistry|biology|english|math)\.png$/;
export const isWideIcon = (src: string) => WIDE_ICONS.test(src);

/** Cover art (circle collage) per subject, used on subject banners. */
export function subjectCover(name: string): string | null {
  const n = (name || "").toLowerCase();
  if (/physic/.test(n)) return "/covers/physics.jpg";
  if (/chem/.test(n)) return "/covers/chemistry.jpg";
  if (/(bio|zoology|botany)/.test(n)) return "/covers/biology.jpg";
  return null;
}

export function folderIcon(name: string): string {
  const n = (name || "").toLowerCase();
  const S = (k: string) => `/icons/subjects/${k}.png`;
  if (/(notice|announce|update)/.test(n)) return ICONS.megaphone;
  if (/(physical\s*ed|\bp\.?\s?e\.?\b|\bpt\b)/.test(n)) return ICONS.pe;
  if (/(sport|game|yoga|fitness)/.test(n)) return ICONS.sport;
  if (/physic/.test(n)) return ICONS.physics;
  if (/chem/.test(n)) return ICONS.chemistry;
  if (/(bio|zoology|botany)/.test(n)) return ICONS.biology;
  if (/english|grammar/.test(n)) return ICONS.english;
  if (/(computer|coding|programming|informatics|\bit\b|\bcs\b)/.test(n)) return ICONS.computer;
  if (/(math|aptitude|reasoning|algebra|trigonometr|calculus|geometry)/.test(n)) return ICONS.math;
  if (/(geograph)/.test(n)) return S("geography");
  if (/(history|civics|polity|social|\bsst\b|economics)/.test(n)) return S("history");
  if (/(hindi|sanskrit|urdu|literature|marathi)/.test(n)) return S("literature");
  if (/spanish|french|german/.test(n)) return S("spanish");
  if (/(art|drawing|craft)/.test(n)) return S("art");
  if (/(music|song)/.test(n)) return S("music");
  if (/science/.test(n)) return S("science");
  if (/(image|photo|gallery|picture)/.test(n)) return ICONS.folderImage;
  if (/(download|pdf|material|study|note)/.test(n)) return ICONS.folderDownload;
  if (/(dpp|practice|test|sheet)/.test(n)) return ICONS.notes;
  if (/(link|resource|telegram|join|website|group)/.test(n)) return ICONS.link;
  if (/(lecture|video|class|recording)/.test(n)) return ICONS.lecture;
  return ICONS.folder;
}

/** Rounded icon tile used by folder rows and note rows. `wide` gives a landscape tile for word-mark style art. */
export function IconTile({ src, size = 56, wide = false }: { src: string; size?: number; wide?: boolean }) {
  const w = wide ? Math.round(size * 1.55) : size;
  return (
    <span
      className="ac-tile ac-tile-art relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl"
      style={{ width: w, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} loading="lazy" className="select-none object-contain" style={{ maxWidth: w * 0.86, maxHeight: size * 0.82 }} />
    </span>
  );
}

/** "LIVE" pill image. */
export function LivePill({ className = "h-5" }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={ICONS.live} alt="LIVE" draggable={false} className={`w-auto select-none ${className}`} />;
}

/** Small chip with a local icon (e.g. "12 lectures"). */
export function MetaChip({ icon, label }: { icon: string; label: string }) {
  return (
    <span className="ac-pill inline-flex items-center gap-1 rounded-full py-0.5 pl-1 pr-2.5 text-[11px] font-bold">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={icon} alt="" draggable={false} className="h-4 w-4 object-contain" />
      {label}
    </span>
  );
}

/** Folder style row (subject / chapter). */
export function FolderRow({
  name,
  hint,
  count,
  countLabel = "lectures",
  icon,
  meta,
  index,
  onOpen,
}: {
  name: string;
  hint?: string;
  count?: number;
  countLabel?: string;
  icon?: string;
  meta?: React.ReactNode;
  index?: number;
  onOpen: () => void;
}) {
  const hasIndex = typeof index === "number";
  return (
    <button onClick={onOpen} className="ac-card ac-press group flex w-full cursor-pointer items-center gap-3.5 p-3 text-left">
      {hasIndex ? (
        <span className="ac-tile flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl">
          <span className="ac-accent text-lg font-extrabold">{index}</span>
        </span>
      ) : (
        <IconTile src={icon || folderIcon(name)} wide={isWideIcon(icon || folderIcon(name))} />
      )}
      <span className="min-w-0 flex-1">
        <span className="ac-ink line-clamp-2 block text-[15.5px] font-bold leading-snug">{name}</span>
        {typeof count === "number" && (
          <span className="ac-pill mt-1 inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold">
            {count} {countLabel}
          </span>
        )}
        {hint && <span className="ac-muted mt-0.5 block truncate text-[11.5px] font-medium">{hint}</span>}
        {meta}
      </span>
      <span className="ac-chev flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-transform group-active:translate-x-0.5">
        <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
      </span>
    </button>
  );
}

/** Segmented pill tabs (Video | PDF | Test …). */
export function SegTabs<K extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: K; label: string; icon?: React.ReactNode; count?: number }[];
  active: K;
  onChange: (k: K) => void;
}) {
  return (
    <div role="tablist" className="ac-card ac-no-scrollbar flex items-center gap-1 overflow-x-auto rounded-full p-1">
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <button
            key={t.key}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.key)}
            className={`flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-bold transition-all ${on ? "ac-seg-on" : "ac-muted"}`}
          >
            {t.icon}
            {t.label}
            {typeof t.count === "number" && t.count > 0 && (
              <span className="rounded-full px-1.5 text-[10px] font-extrabold" style={{ background: on ? "rgba(255,255,255,.22)" : "var(--ac-chip)" }}>{t.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyBox({ title, hint, icon }: { title: string; hint?: string; icon?: React.ReactNode }) {
  return (
    <div className="ac-card ac-muted flex flex-col items-center rounded-3xl border-dashed px-6 py-10 text-center text-sm">
      {icon && <div className="ac-tile ac-accent mb-3 flex h-14 w-14 items-center justify-center rounded-2xl">{icon}</div>}
      <p className="ac-ink text-[15px] font-bold">{title}</p>
      {hint && <p className="mt-1 max-w-xs">{hint}</p>}
    </div>
  );
}

export function Thumb({ src, alt, className }: { src?: string; alt?: string; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={!src || bad ? DEFAULT_THUMBNAIL : src}
      alt={alt ?? ""}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setBad(true)}
      className={className}
    />
  );
}

export function Skel({ className = "" }: { className?: string }) {
  return <div className={`ac-skel rounded-2xl ${className}`} />;
}

export function Toast({ msg }: { msg: string }) {
  if (!msg) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 md:bottom-8">
      <span className="ac-pop rounded-2xl bg-[#1E1650] px-5 py-3 text-sm font-semibold text-white shadow-xl shadow-black/30 ring-1 ring-white/10">{msg}</span>
    </div>
  );
}

export const cleanName = (raw: string) => (raw || "").replace(/_/g, " ").replace(/\s+/g, " ").trim() || "Untitled";
