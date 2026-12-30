"use client";

import { useEffect, useMemo, useState } from "react";
import { Play, Video, FileText, ClipboardList, Loader2 } from "lucide-react";
import { useApp } from "@/lib/store";
import { BRAND_LOGO } from "@/lib/branding";
import { memGet, memSet, prefetchLecture, warmPlayerEngine } from "@/lib/prefetch";
import { BackHeader, EmptyBox, IconTile, ICONS, SegTabs, Skel, Thumb, cleanName } from "./ui";

interface LectureItem { id: string; title: string; date?: string; isLocked?: boolean; videoId?: string; videoType?: string; videoUrl?: string; thumbnail?: string; duration?: string }
interface NoteItem { id: string; title: string; date?: string }
type Mode = "lectures" | "notes" | "dpps";

const base = (b: string, s: string) => `/api/batches/${b}/subjects/${encodeURIComponent(s)}/contents`;

export function TopicView({ batchId, subjectSlug, topicId }: { batchId: string; subjectSlug: string; topicId: string }) {
  const { navigate, goUp } = useApp();
  const topicName = useApp((s) => s.topicName) || "Chapter";
  const ck = `topic:${batchId}:${subjectSlug}:${topicId}`;
  const [mode, setModeRaw] = useState<Mode>(() => memGet<Mode>(`${ck}:mode`) ?? "lectures");
  const setMode = (m: Mode) => { memSet(`${ck}:mode`, m); setModeRaw(m); };
  // Cached copy shows instantly when you come Back; a fresh copy replaces it quietly.
  const [lectures, setLectures] = useState<LectureItem[] | null>(() => memGet<LectureItem[]>(`${ck}:videos`) ?? null);
  const [notes, setNotes] = useState<NoteItem[] | null>(() => memGet<NoteItem[]>(`${ck}:notes`) ?? null);
  const [dpps, setDpps] = useState<NoteItem[] | null>(() => memGet<NoteItem[]>(`${ck}:dpps`) ?? null);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    warmPlayerEngine();
    const get = (type: string, key: string, pages: number, set: (v: never) => void) =>
      fetch(`${base(batchId, subjectSlug)}?contentType=${type}&tag=${encodeURIComponent(topicId)}&pages=${pages}`)
        .then((r) => r.json())
        .then((d) => { const items = d?.items ?? []; memSet(`${ck}:${key}`, items);
          for (const it of items as LectureItem[]) if (it?.videoUrl) memSet(`live:${it.id}`, { url: it.videoUrl, urlType: it.videoType }); if (alive) set(items as never); })
        .catch(() => { if (alive) set((memGet(`${ck}:${key}`) ?? []) as never); });
    get("videos", "videos", 6, setLectures as (v: never) => void);
    get("notes", "notes", 4, setNotes as (v: never) => void);
    get("DppNotes", "dpps", 4, setDpps as (v: never) => void);
    return () => { alive = false; };
  }, [batchId, subjectSlug, topicId, ck]);

  const play = async (l: LectureItem) => {
    setBusy(l.id);
    try {
      navigate({ view: "watch", batchId, subjectSlug, topicId, contentId: l.id, lectureTitle: l.title, videoId: l.videoId, videoType: l.videoType ?? "youtube" });
    } finally {
      setBusy(null);
    }
  };

  const openPdf = async (n: NoteItem) => {
    setBusy(n.id);
    try {
      const res = await fetch(`/api/batches/${batchId}/subjects/${encodeURIComponent(subjectSlug)}/schedule/${n.id}`);
      const d = await res.json();
      const url: string | undefined = d?.notes?.[0]?.url;
      if (url) navigate({ view: "pdf", batchId, subjectSlug, contentId: n.id, lectureTitle: d?.notes?.[0]?.name ?? n.title, videoId: url });
    } finally {
      setBusy(null);
    }
  };

  const tabs = useMemo(() => [
    { key: "lectures" as Mode, label: "Video", icon: <Video className="h-4 w-4" />, count: lectures?.length },
    { key: "notes" as Mode, label: "Notes", icon: <FileText className="h-4 w-4" />, count: notes?.length },
    { key: "dpps" as Mode, label: "DPP", icon: <ClipboardList className="h-4 w-4" />, count: dpps?.length },
  ], [lectures, notes, dpps]);

  const list = mode === "lectures" ? lectures : mode === "notes" ? notes : dpps;

  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-10">
      <BackHeader title={cleanName(topicName)} logo={BRAND_LOGO} onBack={goUp} />
      <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-3 px-4 pt-3 sm:px-6 lg:max-w-6xl lg:grid-cols-2 lg:gap-4 lg:pt-6">
        <div className="lg:col-span-2"><SegTabs tabs={tabs} active={mode} onChange={setMode} /></div>

        {list === null ? (
          Array.from({ length: 4 }).map((_, i) => <Skel key={i} className="h-24" />)
        ) : list.length === 0 ? (
          <div className="lg:col-span-2"><EmptyBox title={mode === "lectures" ? "Abhi koi lecture nahi" : mode === "notes" ? "Abhi koi notes nahi" : "Abhi koi DPP nahi"} /></div>
        ) : mode === "lectures" ? (
          (list as LectureItem[]).map((l, i) => (
            <button key={l.id} onClick={() => play(l)} onPointerDown={() => !l.isLocked && prefetchLecture(batchId, subjectSlug, l.id)} className="ac-card ac-press flex w-full cursor-pointer gap-3 p-3 text-left">
              <span className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-xl bg-black/20 sm:w-44">
                <Thumb src={l.thumbnail} alt="" className="h-full w-full object-cover" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#5A4BDA] text-white shadow-lg">
                    {busy === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
                  </span>
                </span>
                {l.duration && <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-bold text-white">{l.duration}</span>}
              </span>
              <span className="flex min-w-0 flex-1 flex-col justify-center">
                <span className="ac-accent text-[11px] font-bold">Class {i + 1}</span>
                <span className="ac-ink line-clamp-2 text-[14px] font-bold leading-snug">{l.title}</span>
                {l.date && <span className="ac-muted mt-0.5 text-[11.5px]">{new Date(l.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
              </span>
            </button>
          ))
        ) : (
          (list as NoteItem[]).map((n) => (
            <button key={n.id} onClick={() => openPdf(n)} className="ac-card ac-press flex w-full cursor-pointer items-center gap-3 p-3.5 text-left">
              {busy === n.id ? (
                <span className="ac-tile flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"><Loader2 className="ac-accent h-5 w-5 animate-spin" /></span>
              ) : (
                <IconTile src={mode === "notes" ? ICONS.folderDownload : ICONS.notes} size={48} />
              )}
              <span className="min-w-0 flex-1">
                <span className="ac-ink line-clamp-2 block text-[14px] font-semibold leading-snug">{n.title}</span>
                <span className="ac-muted text-[11.5px]">PDF · tap to open</span>
              </span>
            </button>
          ))
        )}
      </main>
    </div>
  );
}
