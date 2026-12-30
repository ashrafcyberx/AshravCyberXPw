"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useApp } from "@/lib/store";
import {
  GlassBadge,
  GlassButton,
  GlassCard,
  GlassSkeleton,
  SafeImage,
} from "./glass";
import {
  FileText,
  ListVideo,
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Circle,
  Download,
  Eye,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { lxpwWatchUrl } from "@/lib/study-api";
import { firebaseAuth, recordLectureProgress } from "@/lib/firebase";
import { AshrafPlayer, BackupPlayerPopup } from "../ashraf/ashraf-player";
import { fetchDetail, fetchStream, memGet, memSet, prefetchLecture } from "@/lib/prefetch";
import { BRAND_LOGO, BRAND_NAME } from "@/lib/branding";
import { pdfDownloadHref } from "@/lib/pdf";
import { ThemeToggle } from "../ashraf/theme-toggle";

export interface StreamResolution {
  playable: boolean;
  kind: "mp4" | "hls" | "dash" | "unknown";
  url: string;
  reason?: string;
  diagUrl?: string;
  diag?: string;
  folder?: string;
  engine?: "hls" | "dash" | "native";
  manifestVia?: string;
  clearKey?: string;
  clearKid?: string;
  sig?: string;
  title?: string;
  duration?: string;
}

/* --------------------------------- component --------------------------------- */

export function WatchView({
  batchId,
  subjectSlug,
  topicId,
  contentId,
  playerOnly = false,
}: {
  batchId: string;
  subjectSlug: string;
  topicId?: string;
  contentId: string;
  playerOnly?: boolean;
}) {
  const { navigate, goUp } = useApp();
  const back = goUp;
  const appState = useApp();

  const [videoId, setVideoId] = useState<string | undefined>(appState.videoId || undefined);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(appState.videoId || undefined);
  const [urlType, setUrlType] = useState<string>("youtube");
  const [stream, setStream] = useState<StreamResolution | null>(null);
  const [resolving, setResolving] = useState(false);
  const streamArgs = useRef<{ apiId: string; url?: string } | null>(null);
  const reresolve = useCallback(() => {
    const a = streamArgs.current;
    if (!a) return;
    setStream(null);
    fetchStream(a.apiId, a.url, true, { batchId, subjectId: subjectSlug, childId: contentId })
      .then((sj) => setStream({ ...sj, playable: !!sj.playable }))
      .catch(() => setStream({ playable: false, kind: "unknown", url: "", reason: "Could not resolve stream." }));
  }, [batchId, subjectSlug, contentId]);
  const [title, setTitle] = useState(appState.lectureTitle ?? "");
  const [thumbnail, setThumbnail] = useState("");
  const [notes, setNotes] = useState<NoteDoc[]>([]);
  const [playlist, setPlaylist] = useState<PlaylistLecture[]>(() => memGet<PlaylistLecture[]>(`pl:${batchId}:${subjectSlug}:${topicId ?? ""}`) ?? []);
  const [loading, setLoading] = useState(!appState.videoId);
  const [bookmarkSet, setBookmarkSet] = useState(false);
  const [panelTab, setPanelTab] = useState<PanelTab>("videos");

  /* ------------------------ completed classes (per batch) ------------------------ */
  const doneKey = `ac:done:${batchId}`;
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(doneKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setDone(Array.isArray(parsed) ? parsed.filter((x: unknown): x is string => typeof x === "string") : []);
    } catch { setDone([]); }
  }, [doneKey]);
  const markDone = useCallback((id: string, on: boolean) => {
    setDone((prev) => {
      const set = new Set(prev);
      if (on) set.add(id); else set.delete(id);
      const next = [...set];
      try { localStorage.setItem(doneKey, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  }, [doneKey]);

  /* ----------------------------- fetch detail ----------------------------- */
  useEffect(() => {
    let alive = true;
    fetchDetail(batchId, subjectSlug, contentId)
      .catch(() => null)
      .then(async (d0) => {
        // Live classes: the schedule row (opened from the Live page) carries the stream url.
        const fb = memGet<{ url?: string; urlType?: string }>(`live:${contentId}`);
        let d = d0;
        if (fb?.url) {
          const yt = fb.url.match(/(?:youtube\.com\/(?:watch\?v=|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
          const type = yt ? "youtube" : (fb.urlType && fb.urlType !== "youtube" ? fb.urlType : "penpencilvdo");
          if (!d?.success) {
            d = { success: true, lecture: { urlType: type, videoId: yt?.[1], videoUrl: fb.url, videoApiId: contentId }, notes: [] };
          } else if (!d.lecture?.videoUrl && !d.lecture?.videoId) {
            d = { ...d, lecture: { ...d.lecture, urlType: type, videoId: yt?.[1], videoUrl: fb.url, videoApiId: d.lecture?.videoApiId || contentId } };
          }
        }
        if (!alive || !d?.success) {
          if (alive) setLoading(false);
          return;
        }
        const lec = d.lecture ?? {};
        if (lec.title) setTitle(lec.title);
        if (lec.thumbnail) setThumbnail(lec.thumbnail);
        setNotes(d.notes ?? []);
        const type = (lec.urlType ?? "youtube").toLowerCase();
        setUrlType(type);
        setVideoUrl(lec.videoUrl ?? lec.videoId ?? undefined);
        setVideoId(type === "youtube" ? (lec.videoId ?? lec.videoUrl) : undefined);
        if (type === "youtube") {
          if (lec.videoId || lec.videoUrl) setVideoId(lec.videoId ?? lec.videoUrl);
          setLoading(false);
        } else {
          setVideoId(undefined);
          setResolving(false);
          setLoading(false);
          const apiId = lec.videoApiId || lec.videoId || (lec.videoUrl ? contentId : "");
          if (apiId) {
            streamArgs.current = { apiId, url: lec.videoUrl || undefined };
            fetchStream(apiId, lec.videoUrl || undefined, false, { batchId, subjectId: subjectSlug, childId: contentId })
              .then((sj) => {
                if (alive) setStream({ ...sj, playable: !!sj.playable });
              })
              .catch(() => {
                if (alive)
                  setStream({ playable: false, kind: "unknown", url: "", reason: "Could not resolve stream." });
              });
          } else if (alive) {
            setStream({ playable: false, kind: "unknown", url: "", reason: "No stream attached yet." });
          }
        }
      })
      .catch(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [batchId, subjectSlug, contentId]);

  /* ------------------------------ playlist -------------------------------- */
  useEffect(() => {
    if (!topicId) return;
    let alive = true;
    fetch(
      `/api/batches/${batchId}/subjects/${encodeURIComponent(subjectSlug)}/contents?contentType=videos&tag=${encodeURIComponent(topicId)}&pages=6`
    )
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        for (const x of (d?.items ?? []) as { id: string; videoUrl?: string; videoType?: string }[]) {
          if (x?.videoUrl && !memGet(`live:${x.id}`)) memSet(`live:${x.id}`, { url: x.videoUrl, urlType: x.videoType });
        }
        const list = orderPlaylist(
          (d?.items ?? []).map((x: PlaylistLecture) => ({
            id: x.id,
            title: x.title ?? "",
            thumbnail: x.thumbnail,
            duration: x.duration,
            isLocked: x.isLocked,
          }))
        );
        memSet(`pl:${batchId}:${subjectSlug}:${topicId}`, list);
        setPlaylist(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [batchId, subjectSlug, topicId]);

  /* warm up the next class so "Next" starts almost instantly */
  useEffect(() => {
    const i = playlist.findIndex((p) => p.id === contentId);
    const nx = i >= 0 ? playlist[i + 1] : undefined;
    if (!nx || nx.isLocked) return;
    const t = setTimeout(() => prefetchLecture(batchId, subjectSlug, nx.id), 2500);
    return () => clearTimeout(t);
  }, [playlist, contentId, batchId, subjectSlug]);

  /* ------------------------------ bookmark -------------------------------- */
  useEffect(() => {
    let alive = true;
    fetch("/api/bookmarks")
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setBookmarkSet((d?.items ?? []).some((b: { contentId: string }) => b.contentId === contentId));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [contentId]);

  const toggleBookmark = async () => {
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "lecture",
        contentId,
        batchId,
        batchName: appState.batchName ?? "",
        subjectName: appState.subjectName ?? "",
        title,
        subtitle: appState.topicName ?? "",
        url: videoId,
        urlType: urlType === "youtube" ? "youtube" : stream?.kind ?? "hls",
        thumbnail: "",
      }),
    });
    const d = await res.json();
    if (d?.success) setBookmarkSet(d.bookmarked);
  };

  /* --------------------------- history tracking --------------------------- */
  const savePosition = useCallback(
    (pos: number) => {
      fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          batchName: appState.batchName ?? "",
          batchImage: appState.batchImage ?? "",
          subjectId: subjectSlug,
          subjectName: appState.subjectName ?? prettify(subjectSlug),
          subjectSlug,
          topicId,
          topicName: appState.topicName ?? "",
          contentId,
          lectureTitle: title,
          videoId,
          videoType: urlType === "youtube" ? "youtube" : stream?.kind ?? "hls",
          positionSec: Math.floor(pos),
        }),
      }).catch(() => {});
      const user = firebaseAuth.currentUser;
      const minute = Math.floor(pos / 60);
      if (user && minute > leaderboardMinuteRef.current) {
        leaderboardMinuteRef.current = minute;
        recordLectureProgress({
          userId: user.uid,
          userName: user.displayName ?? "Learner",
          photoURL: user.photoURL,
          batchId,
          contentId,
          seconds: pos,
        }).catch(() => {});
      }
    },
    [batchId, subjectSlug, topicId, contentId, title, videoId, urlType, stream, appState.batchName, appState.batchImage, appState.subjectName, appState.topicName]
  );

  /* ------------------- history ping (once) -------------------- */
  const historyInitRef = useRef<string | null>(null);
  const leaderboardMinuteRef = useRef(-1);
  useEffect(() => {
    if (historyInitRef.current !== contentId) {
      historyInitRef.current = contentId;
      savePosition(0);
    }
  }, [contentId, savePosition]);

  if (playerOnly && !videoId && (loading || resolving)) {
    return (
      <main className="fixed inset-0 flex items-center justify-center bg-black p-3 sm:p-8">
        <GlassSkeleton className="aspect-video w-full max-w-6xl" />
      </main>
    );
  }

  if (playerOnly) {
    const idx = playlist.findIndex((p) => p.id === contentId);
    const prev = idx > 0 ? playlist[idx - 1] : undefined;
    const next = idx >= 0 && idx < playlist.length - 1 ? playlist[idx + 1] : undefined;
    const openLecture = (p: PlaylistLecture) =>
      navigate({ view: "watch", batchId, subjectSlug, topicId, contentId: p.id, lectureTitle: p.title }, { replace: true });
    const isDone = done.includes(contentId);
    const doneInList = playlist.filter((p) => done.includes(p.id)).length;
    const openNote = (n: NoteDoc) => navigate({ view: "pdf", lectureTitle: n.name, videoId: n.url });
    const classLabel = idx >= 0 ? `Class ${idx + 1} of ${playlist.length}` : "Lecture";

    return (
      <main className="sb-scroll fixed inset-0 flex min-h-0 min-w-0 flex-col overflow-y-auto" style={{ background: "var(--ac-page)", color: "var(--ac-ink)" }}>
        {/* Top bar */}
        <div className="sticky top-0 z-30 flex items-center gap-1.5 bg-gradient-to-r from-[#2E2392] to-[#4B3DC4] px-2 py-2.5 text-white shadow-lg sm:px-4" style={{ paddingTop: "max(10px, env(safe-area-inset-top))" }}>
          <button onClick={back} aria-label="Back" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full active:bg-white/15">
            <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
          </button>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[15px] font-bold sm:text-base">{title || "Class"}</p>
            {(appState.subjectName || appState.topicName) && (
              <p className="truncate text-[11.5px] text-white/70">{[appState.subjectName, appState.topicName].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          <ThemeToggle className="text-white active:bg-white/15 sm:hover:bg-white/10" />
          <img src={BRAND_LOGO} alt={BRAND_NAME} className="mr-1 h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-white/30" />
        </div>

        <div className="mx-auto w-full max-w-[1500px] flex-1 lg:grid lg:grid-cols-[minmax(0,1fr)_390px] lg:items-start lg:gap-6 lg:px-5 lg:py-5">
          {/* player + details */}
          <div className="min-w-0">
            <div className="w-full bg-black lg:overflow-hidden lg:rounded-2xl">
              <PlayerBlock
                batchId={batchId}
                subjectSlug={subjectSlug}
                contentId={contentId}
                urlType={urlType}
                videoId={videoId}
                videoUrl={videoUrl}
                stream={stream}
                onRefetch={reresolve}
                title={title}
                notes={notes}
                nextTitle={next?.title}
                onNext={next ? () => openLecture(next) : undefined}
                onEnded={() => markDone(contentId, true)}
                onPosition={savePosition}
                onOpenNote={(url, name) => navigate({ view: "pdf", lectureTitle: name, videoId: url })}
              />
            </div>

            <div className="space-y-3.5 px-3 py-4 sm:px-5 lg:px-0">
              {/* Class info */}
              <section className="ac-card p-4 sm:p-5">
                <h1 className="ac-ink line-clamp-3 text-[18px] font-extrabold leading-snug sm:text-2xl">{title}</h1>
                {appState.topicName && <p className="ac-muted mt-1 truncate text-[14px] font-semibold">{appState.topicName}</p>}

                <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                  <span className="ac-chip ac-accent rounded-full px-2.5 py-1 text-[12px] font-bold">{classLabel}</span>
                  {playlist.length > 0 && <span className="ac-muted text-[12.5px] font-medium">{playlist.length} videos</span>}
                  {isDone && (
                    <span className="flex items-center gap-1 text-[12.5px] font-bold text-emerald-500">
                      <CheckCircle2 className="h-4 w-4" /> Completed
                    </span>
                  )}
                </div>

                {(appState.batchName || appState.subjectName) && (
                  <div className="ac-no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1">
                    {appState.batchName && (
                      <button onClick={() => navigate({ view: "batch", batchId })} className="ac-chip ac-accent max-w-[78vw] shrink-0 cursor-pointer truncate rounded-full px-3 py-1.5 text-[12px] font-bold sm:max-w-md">
                        {appState.batchName}
                      </button>
                    )}
                    {appState.subjectName && <span className="ac-chip ac-muted shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold">{appState.subjectName}</span>}
                  </div>
                )}

                {/* Previous · Next */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    disabled={!prev}
                    onClick={() => prev && openLecture(prev)}
                    className="ac-chip ac-ink ac-bd flex h-[54px] min-w-0 cursor-pointer items-center gap-2 rounded-2xl pl-2.5 pr-3 text-left transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-5 w-5 shrink-0" />
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[14px] font-bold">Previous</span>
                      <span className="ac-muted block truncate text-[11px] font-medium">{prev ? `Class ${idx}` : "First class"}</span>
                    </span>
                  </button>
                  <button
                    disabled={!next}
                    onClick={() => next && openLecture(next)}
                    className="ac-next flex h-[54px] min-w-0 cursor-pointer items-center justify-end gap-2 rounded-2xl pl-3 pr-2.5 text-right shadow-md transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span className="min-w-0 leading-tight">
                      <span className="block text-[14px] font-extrabold">Next</span>
                      <span className="block truncate text-[11px] font-medium text-white/75">{next ? `Class ${idx + 2}` : "Last class"}</span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0" />
                  </button>
                </div>

                {/* Mark complete · Save */}
                <div className="mt-2.5 flex gap-2.5">
                  <button
                    onClick={() => markDone(contentId, !isDone)}
                    className={`ac-bd flex h-12 min-w-0 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-bold transition active:scale-[0.98] ${isDone ? "ac-ok-chip" : "ac-chip ac-ink"}`}
                  >
                    {isDone ? <CheckCircle2 className="h-5 w-5 shrink-0" /> : <Circle className="h-5 w-5 shrink-0" />}
                    <span className="truncate">{isDone ? "Completed" : "Mark as complete"}</span>
                  </button>
                  {videoId && (
                    <button
                      onClick={toggleBookmark}
                      aria-label={bookmarkSet ? "Remove saved lecture" : "Save lecture"}
                      className={`flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl transition active:scale-95 ${bookmarkSet ? "ac-btn" : "ac-chip ac-ink ac-bd"}`}
                    >
                      {bookmarkSet ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}
                    </button>
                  )}
                </div>
              </section>

              {/* Videos | Notes (phones: right under the class info) */}
              <div className="pb-6 lg:hidden">
                <StudyPanel
                  tab={panelTab}
                  setTab={setPanelTab}
                  playlist={playlist}
                  contentId={contentId}
                  done={done}
                  doneCount={doneInList}
                  chapterName={appState.topicName}
                  onOpen={openLecture}
                  notes={notes}
                  onOpenNote={openNote}
                />
              </div>
            </div>
          </div>

          {/* Videos | Notes (desktop side column) */}
          <aside className="hidden min-w-0 lg:sticky lg:top-[76px] lg:block">
            <StudyPanel
              tab={panelTab}
                  setTab={setPanelTab}
                  playlist={playlist}
                  contentId={contentId}
                  done={done}
                  doneCount={doneInList}
                  chapterName={appState.topicName}
                  onOpen={openLecture}
                  notes={notes}
                  onOpenNote={openNote}
            />
          </aside>
        </div>
      </main>
    );
  }

  if (!videoId && (loading || resolving)) {
    return (
      <main className="flex-1 w-full px-3 sm:px-5">
        <div className="mx-auto max-w-7xl pt-6 space-y-4">
          <GlassSkeleton className="aspect-video max-w-4xl" />
          <GlassSkeleton className="h-8 w-2/3 max-w-xl" />
        </div>
      </main>
    );
  }

  if (!videoId) {
    return (
      <main className="flex-1 w-full px-3 sm:px-5">
        <div className="mx-auto max-w-7xl pt-6 pb-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <GlassButton variant="glass" size="sm" onClick={back} className="shrink-0">
              <ChevronLeft size={15} /> Back to chapter
            </GlassButton>
          </div>
          <div className="grid gap-5 grid-cols-1 xl:grid-cols-[1fr_360px]">
            <div className="space-y-4 min-w-0">
              <PlayerBlock
                batchId={batchId}
                subjectSlug={subjectSlug}
                contentId={contentId}
                urlType={urlType}
                videoId={videoId}
                videoUrl={videoUrl}
                stream={stream}
                onRefetch={reresolve}
                title={title}
                notes={notes}
                onPosition={savePosition}
                onOpenNote={(url, name) => navigate({ view: "pdf", lectureTitle: name, videoId: url })}
              />
              <LectureMetaCard
                title={title}
                appState={appState}
                batchId={batchId}
                navigate={navigate}
                bookmarkSet={bookmarkSet}
                onBookmark={toggleBookmark}
              />
              <NotesCard notes={notes} />
            </div>
            <aside className="min-w-0">
              <PlaylistCard
                playlist={playlist}
                contentId={contentId}
                onOpen={(p) =>
                  navigate({
                    view: "watch",
                    batchId,
                    subjectSlug,
                    topicId,
                    contentId: p.id,
                    lectureTitle: p.title,
                  }, { replace: true })
                }
              />
            </aside>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full px-3 sm:px-5">
      <div className="mx-auto max-w-[1400px] pt-6 pb-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <GlassButton variant="glass" size="sm" onClick={back} className="shrink-0">
            <ChevronLeft size={15} /> Back to chapter
          </GlassButton>
        </div>

        <div className={cn("grid gap-5", "grid-cols-1 xl:grid-cols-[1fr_360px]")}>
          {/* player column */}
          <div className="space-y-4 min-w-0">
            <PlayerBlock
              batchId={batchId}
              subjectSlug={subjectSlug}
              contentId={contentId}
              urlType={urlType}
              videoId={videoId}
              videoUrl={videoUrl}
              stream={stream}
              onRefetch={reresolve}
              title={title}
              notes={notes}
              onPosition={savePosition}
              onOpenNote={(url, name) => navigate({ view: "pdf", lectureTitle: name, videoId: url })}
            />

            <LectureMetaCard
              title={title}
              appState={appState}
              batchId={batchId}
              navigate={navigate}
              bookmarkSet={bookmarkSet}
              onBookmark={toggleBookmark}
            />

            <NotesCard notes={notes} />
          </div>

          {/* playlist column */}
          <aside className="min-w-0">
            <PlaylistCard
              playlist={playlist}
              contentId={contentId}
              onOpen={(p) =>
                navigate({
                  view: "watch",
                  batchId,
                  subjectSlug,
                  topicId,
                  contentId: p.id,
                  lectureTitle: p.title,
                }, { replace: true })
              }
            />
          </aside>
        </div>
      </div>
    </main>
  );
}

/* ------------------- Ashraf CyberX player (+ backup popup) ------------------- */

function PlayerBlock({
  batchId,
  subjectSlug,
  contentId,
  urlType,
  videoId,
  videoUrl,
  stream,
  onRefetch,
  title,
  notes,
  nextTitle,
  onNext,
  onEnded,
  onPosition,
  onOpenNote,
}: {
  batchId: string;
  subjectSlug: string;
  contentId: string;
  urlType: string;
  videoId?: string;
  videoUrl?: string;
  stream: StreamResolution | null;
  onRefetch?: () => void;
  title: string;
  notes?: NoteDoc[];
  nextTitle?: string;
  onNext?: () => void;
  onEnded?: () => void;
  onPosition?: (seconds: number) => void;
  onOpenNote?: (url: string, name: string) => void;
}) {
  const [failReason, setFailReason] = useState<string | null>(null);
  const [showBackup, setShowBackup] = useState(false);
  const [autoBackup, setAutoBackup] = useState(false);
  const [retry, setRetry] = useState(0);
  const isYoutube = urlType === "youtube" && !!videoId;
  const backupSrc = lxpwWatchUrl({ batchId, subjectSlug, contentId, urlType, youtubeId: videoId, videoUrl });

  // A new lecture starts fresh: close any old popup.
  useEffect(() => { setFailReason(null); setShowBackup(false); setAutoBackup(false); }, [contentId]);

  // Signer (studyspark/vidcloud/streamvideo) is a fragile unofficial relay and can be
  // blocked or down for everyone at once. Rather than leave the learner staring at an
  // error screen, auto-switch to the independent learnxpw mirror a moment after a
  // failure — the Retry / "Try my player again" buttons still let them go back.
  useEffect(() => {
    if (!failReason || showBackup) return;
    const t = setTimeout(() => { setShowBackup(true); setAutoBackup(true); }, 1200);
    return () => clearTimeout(t);
  }, [failReason, showBackup]);

  if (isYoutube) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
        <iframe
          key={videoId}
          src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1&autoplay=1`}
          title={title || "Class video"}
          className="absolute inset-0 h-full w-full border-0"
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
        />
        <div className="pointer-events-none absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-black/45 py-1 pl-1 pr-2.5 opacity-80">
          <img src={BRAND_LOGO} alt="" className="h-5 w-5 rounded-full object-cover" />
          <span className="text-[10px] font-bold text-white/90">{BRAND_NAME}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0">
      <AshrafPlayer
        key={`${contentId}:${retry}`}
        stream={stream}
        resolving={stream === null}
        title={title}
        notes={notes}
        resumeKey={contentId}
        nextTitle={nextTitle}
        onNext={onNext}
        onEnded={onEnded}
        onPosition={onPosition}
        onOpenNote={onOpenNote}
        onFail={(reason) => setFailReason(reason)}
        onRetryStream={() => { setFailReason(null); setShowBackup(false); onRefetch?.(); }}
        onOpenBackup={() => setShowBackup(true)}
      />
      {failReason && showBackup && (
        <BackupPlayerPopup
          embedSrc={backupSrc}
          title={title}
          reason={failReason}
          auto={autoBackup}
          onClose={() => { setShowBackup(false); setAutoBackup(false); }}
          onRetry={() => { setFailReason(null); setShowBackup(false); setAutoBackup(false); onRefetch?.(); setRetry((n) => n + 1); }}
        />
      )}
    </div>
  );
}

/* ------------------------- study panel: Videos | Notes ------------------------- */

type PanelTab = "videos" | "notes";

function StudyPanel({
  tab,
  setTab,
  playlist,
  contentId,
  done,
  doneCount,
  chapterName,
  onOpen,
  notes,
  onOpenNote,
}: {
  tab: PanelTab;
  setTab: (t: PanelTab) => void;
  playlist: PlaylistLecture[];
  contentId: string;
  done: string[];
  doneCount: number;
  chapterName?: string;
  onOpen: (p: PlaylistLecture) => void;
  notes: NoteDoc[];
  onOpenNote: (n: NoteDoc) => void;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  // keep the playing class in view inside the list (without scrolling the page)
  useEffect(() => {
    if (tab !== "videos") return;
    const box = listRef.current;
    const el = activeRef.current;
    if (!box || !el) return;
    box.scrollTo({ top: Math.max(0, el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2), behavior: "smooth" });
  }, [contentId, playlist.length, tab]);

  const pct = playlist.length ? Math.round((doneCount / playlist.length) * 100) : 0;
  const tabCls = (on: boolean) =>
    `flex h-11 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 text-[13.5px] font-bold transition ${on ? "ac-btn shadow-md" : "ac-ink ac-hov"}`;

  return (
    <section className="ac-card overflow-hidden">
      {/* tabs */}
      <div className="ac-bd-b p-2.5">
        <div role="tablist" className="ac-chip grid grid-cols-2 gap-1 rounded-2xl p-1">
          <button role="tab" aria-selected={tab === "videos"} onClick={() => setTab("videos")} className={tabCls(tab === "videos")}>
            <ListVideo size={17} className="shrink-0" />
            <span className="truncate">Videos</span>
            <span className={`shrink-0 rounded-full px-1.5 text-[11px] ${tab === "videos" ? "bg-white/25" : "ac-chip ac-muted"}`}>{playlist.length}</span>
          </button>
          <button role="tab" aria-selected={tab === "notes"} onClick={() => setTab("notes")} className={tabCls(tab === "notes")}>
            <FileText size={17} className="shrink-0" />
            <span className="truncate">Notes &amp; DPP</span>
            <span className={`shrink-0 rounded-full px-1.5 text-[11px] ${tab === "notes" ? "bg-white/25" : "ac-chip ac-muted"}`}>{notes.length}</span>
          </button>
        </div>
      </div>

      {tab === "videos" ? (
        <>
          <div className="ac-bd-b px-4 py-3">
            <p className="ac-ink line-clamp-2 text-[14px] font-bold leading-snug">{chapterName || "Chapter playlist"}</p>
            {playlist.length > 0 && (
              <div className="mt-2.5 flex items-center gap-3">
                <div className="ac-chip h-1.5 flex-1 overflow-hidden rounded-full">
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: "linear-gradient(90deg,#5A4BDA,#7C6CFF)" }} />
                </div>
                <span className="ac-muted shrink-0 text-[11.5px] font-semibold tabular-nums">{doneCount}/{playlist.length} done</span>
              </div>
            )}
          </div>
          <div ref={listRef} className="sb-scroll relative max-h-[70vh] overflow-y-auto lg:max-h-[calc(100vh-300px)]">
            {playlist.length === 0 ? (
              <p className="ac-muted px-5 py-8 text-center text-sm">Playlist unavailable for this chapter.</p>
            ) : (
              <div className="ac-divide">
                {playlist.map((p, i) => {
                  const on = p.id === contentId;
                  const isDone = done.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      ref={on ? activeRef : undefined}
                      onClick={() => !on && onOpen(p)}
                      className={cn("flex w-full cursor-pointer items-start gap-3 px-3.5 py-3 text-left", on ? "ac-on" : "ac-hov")}
                    >
                      <span className="relative aspect-video w-[100px] shrink-0 overflow-hidden rounded-lg bg-black sm:w-[116px]">
                        <SafeImage src={p.thumbnail} alt="" className="h-full w-full object-cover" />
                        {p.duration && <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1.5 py-px text-[10px] font-bold leading-4 text-white">{p.duration}</span>}
                        {on && <span className="absolute inset-0 flex items-center justify-center bg-black/45"><Play className="h-6 w-6 fill-white text-white" /></span>}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="ac-ink line-clamp-3 block break-words text-[13px] font-semibold leading-snug">{p.title}</span>
                        <span className={cn("mt-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold", on ? "ac-accent" : isDone ? "text-emerald-500" : "ac-muted")}>
                          {isDone && !on && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {on ? "Now playing" : isDone ? "Completed" : `Class ${i + 1}`}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : notes.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-5 py-9 text-center">
          <span className="ac-circle ac-muted flex h-12 w-12 items-center justify-center rounded-full"><FileText size={22} /></span>
          <p className="ac-ink text-[14px] font-bold">No notes for this class</p>
          <p className="ac-muted text-[12.5px]">Notes and DPP will show here when they are attached.</p>
        </div>
      ) : (
        <ul className="ac-divide">
          {notes.map((n) => (
            <li key={n.id} className="p-3.5">
              <div className="flex items-start gap-3">
                <span className="ac-circle ac-accent flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"><FileText size={20} /></span>
                <div className="min-w-0 flex-1">
                  <p className="ac-ink break-words text-[14px] font-semibold leading-snug">{n.name.replace(/\.pdf$/i, "")}</p>
                  <p className="ac-muted mt-1 text-[11.5px] font-medium">PDF document</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button onClick={() => onOpenNote(n)} className="ac-chip ac-ink ac-bd flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold transition active:scale-[0.98]">
                  <Eye className="h-4 w-4" /> Read
                </button>
                <a href={pdfDownloadHref(n.url, n.name)} download className="ac-btn flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold transition active:scale-[0.98]">
                  <Download className="h-4 w-4" /> Download
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ------------------------------ shared cards ------------------------------ */

function LectureMetaCard({
  title,
  appState,
  batchId,
  navigate,
  bookmarkSet,
  onBookmark,
}: {
  title: string;
  appState: ReturnType<typeof useApp.getState>;
  batchId: string;
  navigate: ReturnType<typeof useApp.getState>["navigate"];
  bookmarkSet: boolean;
  onBookmark: () => void;
}) {
  return (
    <GlassCard hover={false} className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug">{title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {appState.batchName && (
              <button
                className="cursor-pointer"
                onClick={() => navigate({ view: "batch", batchId })}
              >
                <GlassBadge tone="gold">{appState.batchName}</GlassBadge>
              </button>
            )}
            {appState.subjectName && <GlassBadge>{appState.subjectName}</GlassBadge>}
            {appState.topicName && <GlassBadge>{appState.topicName}</GlassBadge>}
          </div>
        </div>
        <GlassButton variant={bookmarkSet ? "gold" : "glass"} onClick={onBookmark}>
          {bookmarkSet ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
          {bookmarkSet ? "Saved" : "Save"}
        </GlassButton>
      </div>
    </GlassCard>
  );
}

function NotesCard({ notes }: { notes: NoteDoc[] }) {
  const navigate = useApp((s) => s.navigate);
  return (
    <GlassCard hover={false} className="p-5 sm:p-6">
      <h2 className="flex items-center gap-2 font-bold">
        <FileText size={17} className="text-[#f5c242]" /> Attached Notes & DPPs
      </h2>
      {notes.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No notes attached to this lecture.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {notes.map((n) => (
            <button
              key={n.id}
              onClick={() => navigate({ view: "pdf", lectureTitle: n.name, videoId: n.url })}
              className="flex items-center gap-3 rounded-2xl glass-soft px-4 py-3 group text-left cursor-pointer"
            >
              <span className="w-10 h-10 rounded-xl glass flex items-center justify-center text-[#f5c242] shrink-0">
                <FileText size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold line-clamp-1 group-hover:text-[#ffe08a] transition-colors">
                  {n.name}
                </span>
                <span className="block text-[11px] text-muted-foreground">PDF · opens in viewer</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </GlassCard>
  );
}

function PlaylistCard({
  playlist,
  contentId,
  onOpen,
}: {
  playlist: PlaylistLecture[];
  contentId: string;
  onOpen: (p: PlaylistLecture) => void;
}) {
  return (
    <GlassCard hover={false} className="overflow-hidden xl:sticky xl:top-24">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-white/8">
        <ListVideo size={17} className="text-[#f5c242]" />
        <h2 className="font-bold text-sm">Chapter Playlist</h2>
        <span className="ml-auto text-xs text-muted-foreground">{playlist.length}</span>
      </div>
      <div className="max-h-[60vh] overflow-y-auto sb-scroll">
        {playlist.length === 0 ? (
          <p className="px-5 py-8 text-sm text-muted-foreground text-center">
            Playlist unavailable for this chapter.
          </p>
        ) : (
          playlist.map((p, i) => (
            <button
              key={p.id}
              onClick={() => onOpen(p)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer border-b border-white/5 last:border-0",
                p.id === contentId ? "bg-[#f5c242]/10" : "hover:bg-white/5"
              )}
            >
              <span className={cn("text-[11px] font-bold w-5 shrink-0", p.id === contentId ? "text-[#f5c242]" : "text-muted-foreground")}>
                {i + 1}
              </span>
              <span className="relative w-20 aspect-video rounded-lg overflow-hidden shrink-0 border border-white/10">
                <SafeImage src={p.thumbnail} alt="" className="w-full h-full object-cover" />
              </span>
              <span className={cn("min-w-0 flex-1 text-[13px] leading-snug line-clamp-2 font-medium", p.id === contentId && "text-[#ffe08a]")}>
                {p.title}
              </span>
            </button>
          ))
        )}
      </div>
    </GlassCard>
  );
}

/* --------------------------------- types ----------------------------------- */

interface NoteDoc {
  id: string;
  name: string;
  url: string;
  note?: string;
}

interface PlaylistLecture {
  id: string;
  title: string;
  thumbnail?: string;
  duration?: string;
  isLocked?: boolean;
}

/* --------------------------------- helpers ---------------------------------- */

/**
 * The API lists newest lecture first ("Lec 4, 3, 2, 1"), which made Next go backwards.
 * When every title carries its own number ("Motion In Plane 3: ..."), sort 1 -> N.
 * Otherwise the original order is kept.
 */
function orderPlaylist(items: PlaylistLecture[]): PlaylistLecture[] {
  if (items.length < 2) return items;
  const nums = items.map((p) => {
    const m = (p.title ?? "").match(/(\d+)\s*[:：]/);
    return m ? parseInt(m[1], 10) : NaN;
  });
  if (nums.some((n) => Number.isNaN(n)) || new Set(nums).size !== nums.length) return items;
  return items
    .map((p, i) => ({ p, n: nums[i] }))
    .sort((x, y) => x.n - y.n)
    .map((x) => x.p);
}

function prettify(slug: string): string {
  return slug
    .split("-")
    .slice(0, -1)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}