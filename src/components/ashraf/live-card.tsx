"use client";

import { useState } from "react";
import { Play, Clock, Radio, Loader2, CalendarClock, CheckCircle2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { memSet } from "@/lib/prefetch";
import { LivePill, Thumb } from "./ui";

export interface LiveClassItem {
  id: string;
  title: string;
  subject: string;
  batchSubjectId: string;
  startTime: string;
  endTime: string;
  thumbnail: string;
  duration: string;
  teacher: string;
  url?: string;
  urlType?: string;
  status: "live" | "upcoming" | "ended";
  day: "today" | "yesterday" | "other";
}

export interface LiveData {
  live: LiveClassItem[];
  upcoming: LiveClassItem[];
  endedToday: LiveClassItem[];
  endedYesterday: LiveClassItem[];
}

export function fmtClock(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

/** Resolve the subject slug for a class, then open it in the player. */
export function useOpenClass() {
  const { navigate } = useApp();
  const [busy, setBusy] = useState<string | null>(null);

  const open = async (batch: { id: string; name: string; image?: string }, c: LiveClassItem) => {
    setBusy(c.id);
    try {
      const r = await fetch(`/api/batches/${batch.id}`);
      const d = await r.json();
      const subjects: { id: string; name: string; slug: string }[] = d?.subjects ?? [];
      const sub =
        subjects.find((s) => s.id === c.batchSubjectId) ||
        subjects.find((s) => c.subject && s.name.toLowerCase().includes(c.subject.toLowerCase())) ||
        subjects[0];
      if (!sub) return;
      // the live schedule row carries the stream url; the lecture endpoint often does not
      if (c.url) memSet(`live:${c.id}`, { url: c.url, urlType: c.urlType });
      navigate({
        view: "watch",
        batchId: batch.id,
        batchName: batch.name,
        batchImage: batch.image,
        subjectSlug: sub.slug,
        subjectName: sub.name,
        contentId: c.id,
        lectureTitle: c.title,
      });
    } finally {
      setBusy(null);
    }
  };
  return { open, busy };
}

const STATUS = {
  live: { label: "LIVE NOW", cls: "bg-red-500 text-white", Icon: Radio },
  upcoming: { label: "SCHEDULED", cls: "bg-[var(--ac-pw)] text-white", Icon: CalendarClock },
  ended: { label: "ENDED", cls: "bg-black/70 text-white", Icon: CheckCircle2 },
} as const;

export function LiveClassCard({
  c,
  busy,
  onOpen,
  batchLabel,
}: {
  c: LiveClassItem;
  busy: boolean;
  onOpen: () => void;
  batchLabel?: string;
}) {
  const s = STATUS[c.status];
  const canWatch = c.status !== "upcoming";
  const isLive = c.status === "live";
  return (
    <article className={`ac-card overflow-hidden ${isLive ? "ring-2 ring-red-500/70" : ""}`}>
      <div className="relative aspect-video w-full overflow-hidden bg-black/20">
        <Thumb src={c.thumbnail} alt={c.title} className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <span className={`absolute left-3 top-3 flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-extrabold tracking-wider shadow ${s.cls}`}>
          <span className={`h-1.5 w-1.5 rounded-full bg-white ${isLive ? "ac-live-dot" : ""}`} />
          {s.label}
        </span>
        {c.duration && <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">{c.duration}</span>}
        <div className="absolute inset-x-3 bottom-2.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-white/90">
          <Clock className="h-3.5 w-3.5" /> {fmtClock(c.startTime)}{c.endTime ? ` – ${fmtClock(c.endTime)}` : ""}
        </div>
      </div>
      <div className="space-y-2.5 p-3.5">
        <div className="min-w-0">
          {(c.subject || batchLabel) && (
            <p className="ac-accent line-clamp-1 text-[11px] font-extrabold uppercase tracking-wider">{[batchLabel, c.subject].filter(Boolean).join(" · ")}</p>
          )}
          <h4 className="ac-ink mt-0.5 line-clamp-2 text-[15px] font-bold leading-snug">{c.title}</h4>
          {c.teacher && <p className="ac-muted mt-1 line-clamp-1 text-[12px]">{c.teacher}</p>}
        </div>
        <button
          onClick={onOpen}
          disabled={!canWatch || busy}
          className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-[13.5px] font-extrabold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${isLive ? "bg-red-500 text-white shadow-lg shadow-red-500/30" : "ac-btn"}`}
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
          {isLive ? "Join live" : c.status === "upcoming" ? `Starts ${fmtClock(c.startTime)}` : "Watch class"}
        </button>
      </div>
    </article>
  );
}

/** Four-block live section: Live now / Scheduled / Ended today / Ended yesterday. */
export function LiveSections({
  data,
  batch,
  batchLabel,
}: {
  data: LiveData;
  batch: { id: string; name: string; image?: string };
  batchLabel?: string;
}) {
  const { open, busy } = useOpenClass();
  const blocks: { key: string; title: string; hint: string; items: LiveClassItem[] }[] = [
    { key: "live", title: "Live now", hint: "Abhi chal rahi classes", items: data.live },
    { key: "up", title: "Scheduled classes", hint: "Aaj ki upcoming classes", items: data.upcoming },
    { key: "today", title: "Ended today", hint: "Aaj khatam hui classes", items: data.endedToday },
    { key: "yday", title: "Ended yesterday", hint: "Kal ki classes", items: data.endedYesterday },
  ];
  return (
    <div className="space-y-6">
      {blocks.map((b) => (
        <section key={b.key} className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="ac-ink flex items-center gap-2 text-[18px] font-extrabold">
              {b.key === "live" && <LivePill className="h-5" />}
              {b.title}
              <span className="rounded-full bg-[#5A4BDA] px-2 py-0.5 text-[11px] font-extrabold text-white">{b.items.length}</span>
            </h3>
            <span className="ac-muted text-[11px]">{b.hint}</span>
          </div>
          {b.items.length === 0 ? (
            <p className="ac-muted rounded-2xl border border-dashed px-4 py-5 text-center text-[13px]" style={{ borderColor: "var(--ac-line)" }}>Is section me abhi koi class nahi hai.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {b.items.map((c) => (
                <LiveClassCard key={c.id} c={c} busy={busy === c.id} batchLabel={batchLabel} onOpen={() => open(batch, c)} />
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
