"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Play, Pause, Volume2, Volume1, VolumeX, Maximize, Minimize, RotateCcw, RotateCw, Settings, Smartphone,
  PictureInPicture2, ChevronLeft, ChevronRight, Check, SlidersHorizontal, Gauge, Minus, Plus,
  AlertCircle, RefreshCw, FileText, X, MonitorPlay, SkipForward, Repeat, FastForward, PlayCircle,
} from "lucide-react";
import { BRAND_LOGO, BRAND_NAME } from "@/lib/branding";
import type { StreamResolution } from "../study-bison/player-view";

export interface PlayerNote { id: string; name: string; url: string }

const ACCENT = "#7C6CFF";
const ACCENT_SOFT = "#B9B0FF";
const MESSAGES = ["Connecting to the video server", "Getting your secure playback key", "Starting playback"];
const STEPS = ["Connecting", "Secure key", "Starting"];
const SPEED_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];

const fmt = (s: number) => {
  if (!s || !isFinite(s) || s < 0) return "0:00";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};
const rateLabel = (r: number) => `${+r.toFixed(2)}x`;

const store = {
  get(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
  del(k: string) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

/** Branded loader — scales with the player box (container units), so it never gets cramped. */
function Loader({ stage, title }: { stage: number; title?: string }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, []);
  const pct = [30, 68, 94][Math.min(stage, 2)];
  return (
    <div
      className="absolute inset-0 z-30 overflow-hidden text-center"
      style={{ containerType: "size", background: "radial-gradient(120% 90% at 50% 38%, #2a1f7a 0%, #120d3a 45%, #07060f 100%)" }}
      role="status"
      aria-live="polite"
    >
      {/* soft grid + glow */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)", backgroundSize: "28px 28px", maskImage: "radial-gradient(circle at 50% 40%,#000,transparent 70%)", WebkitMaskImage: "radial-gradient(circle at 50% 40%,#000,transparent 70%)" }} />
      <div className="ac-glow pointer-events-none absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" style={{ width: "46cqmin", height: "46cqmin", background: `${ACCENT}66` }} />

      <div className="relative flex h-full flex-col items-center justify-center" style={{ gap: "2.4cqh", padding: "3cqh 5cqw" }}>
        {/* logo + rings */}
        <div className="relative shrink-0" style={{ width: "min(26cqh,30cqw)", height: "min(26cqh,30cqw)" }}>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="2.6" />
          </svg>
          <svg viewBox="0 0 100 100" className="ac-spin absolute inset-0 h-full w-full">
            <defs>
              <linearGradient id="acRing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFD60A" />
                <stop offset="55%" stopColor={ACCENT} />
                <stop offset="100%" stopColor={ACCENT} stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="46" fill="none" stroke="url(#acRing)" strokeWidth="3.2" strokeLinecap="round" strokeDasharray="95 195" />
          </svg>
          <div className="absolute overflow-hidden rounded-full bg-black shadow-[0_0_30px_rgba(124,108,255,.45)] ring-1 ring-white/15" style={{ inset: "9%" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND_LOGO} alt="" className="h-full w-full object-cover" />
          </div>
        </div>

        {/* text */}
        <div className="min-w-0 max-w-full">
          <p className="font-extrabold leading-tight tracking-tight text-white" style={{ fontSize: "clamp(15px,5.2cqh,22px)" }}>Preparing your class</p>
          {title && <p className="mx-auto mt-[0.8cqh] max-w-[78cqw] truncate text-slate-400" style={{ fontSize: "clamp(10.5px,3.1cqh,13px)" }}>{title}</p>}
        </div>

        {/* status pill */}
        <div key={stage} className="ac-pop inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-1.5 backdrop-blur" style={{ fontSize: "clamp(10.5px,3.1cqh,12.5px)", color: ACCENT_SOFT }}>
          <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" style={{ background: ACCENT }} /><span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: ACCENT }} /></span>
          {MESSAGES[Math.min(stage, 2)]}…
        </div>

        {/* progress */}
        <div className="w-full max-w-[min(300px,70cqw)]">
          <div className="relative h-[5px] overflow-hidden rounded-full bg-white/10">
            <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700 ease-out" style={{ width: `${pct}%`, background: `linear-gradient(90deg,${ACCENT},#FFD60A)` }} />
            <div className="ac-bar absolute inset-y-0 left-0 w-1/4 rounded-full" style={{ background: "linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent)" }} />
          </div>
          {/* stepper */}
          <ol className="mt-[2.4cqh] flex items-start justify-between" style={{ fontSize: "clamp(9px,2.6cqh,11px)" }}>
            {STEPS.map((label, i) => {
              const done = i < stage;
              const active = i === stage;
              return (
                <li key={label} className="flex flex-1 flex-col items-center gap-1 font-semibold uppercase tracking-wide">
                  <span
                    className="flex h-[18px] w-[18px] items-center justify-center rounded-full border text-[9px] transition-colors"
                    style={done ? { background: ACCENT, borderColor: ACCENT, color: "#fff" } : active ? { borderColor: ACCENT, color: "#fff", boxShadow: `0 0 0 3px ${ACCENT}33` } : { borderColor: "rgba(255,255,255,.18)", color: "#64748b" }}
                  >
                    {done ? <Check className="h-2.5 w-2.5" strokeWidth={3.5} /> : i + 1}
                  </span>
                  <span className={done || active ? "text-slate-100" : "text-slate-600"}>{label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        {seconds >= 8 && <p className="text-slate-500" style={{ fontSize: "clamp(9.5px,2.8cqh,11px)" }}>Slow connection — still trying ({seconds}s)</p>}
      </div>
    </div>
  );
}

type Sheet = null | "main" | "quality" | "speed";

/**
 * Physics Wallah player by Ashraf CyberX.
 * Plays the PW stream (HLS through our signer proxy / DASH ClearKey) directly.
 * If it cannot play, `onFail` is called so the parent can open the backup player popup.
 */
export function AshrafPlayer({
  stream,
  resolving,
  title,
  notes,
  resumeKey,
  nextTitle,
  onNext,
  onPosition,
  onOpenNote,
  onFail,
  onEnded,
  onRetryStream,
  onOpenBackup,
}: {
  stream: StreamResolution | null;
  resolving: boolean;
  title: string;
  notes?: PlayerNote[];
  /** unique id of the lecture — used to resume where the learner stopped */
  resumeKey?: string;
  nextTitle?: string;
  onNext?: () => void;
  onPosition?: (seconds: number) => void;
  onOpenNote?: (url: string, name: string) => void;
  onFail?: (reason: string) => void;
  onEnded?: () => void;
  /** ask the parent to resolve the stream again (bypasses every cache) */
  onRetryStream?: () => void;
  onOpenBackup?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [holdFast, setHoldFast] = useState(false);
  const [qualities, setQualities] = useState<{ id: string; label: string }[]>([]);
  const [quality, setQuality] = useState("auto");
  const qualityRef = useRef<((id: string) => void) | null>(null);
  const [controls, setControls] = useState(true);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [fs, setFs] = useState(false);
  const [rotated, setRotated] = useState(false);
  const [tip, setTip] = useState(false);
  const [slides, setSlides] = useState(false);
  const [flash, setFlash] = useState<null | { side: "l" | "r"; k: number }>(null);
  const [note, setNote] = useState<{ text: string; k: number } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [autoNext, setAutoNext] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [scrub, setScrub] = useState<number | null>(null);
  const [hoverPct, setHoverPct] = useState<number | null>(null);

  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTap = useRef<{ t: number; side: "l" | "r" } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdActive = useRef(false);
  const suppressClick = useRef(false);
  const scrubbing = useRef(false);
  const lastSaved = useRef(0);
  const speedRef = useRef(1);
  const cbRef = useRef({ onPosition, onFail, onEnded, onNext, resumeKey });
  useEffect(() => {
    cbRef.current = { onPosition, onFail, onEnded, onNext, resumeKey };
    speedRef.current = speed;
  });

  const playable = !!stream?.playable && !!stream.url;
  const hasNext = !!onNext && !!nextTitle;

  /* remembered preferences */
  useEffect(() => {
    const sp = parseFloat(store.get("ac:speed") ?? "");
    if (sp >= 0.25 && sp <= 3) { setSpeed(sp); speedRef.current = sp; }
    const vol = parseFloat(store.get("ac:volume") ?? "");
    if (vol >= 0 && vol <= 1) setVolume(vol);
    setAutoNext(store.get("ac:autonext") !== "0");
  }, []);

  const toast = useCallback((text: string) => {
    setNote({ text, k: Date.now() });
    if (noteTimer.current) clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setNote(null), 1600);
  }, []);

  /* resolving = still asking the server for the stream */
  useEffect(() => { if (resolving) { setStage(0); setLoading(true); setError(null); } }, [resolving]);

  /* a stream that cannot play at all -> backup popup right away */
  useEffect(() => {
    if (resolving || !stream || playable) return;
    const reason = stream.reason || "This class has no playable stream on our player.";
    setError(reason);
    setLoading(false);
    cbRef.current.onFail?.(reason);
  }, [resolving, stream, playable]);

  /* ---- attach hls.js / dash.js ---- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || !stream.playable || !stream.url) return;
    let destroyed = false;
    let dispose: (() => void) | undefined;
    let managed = false;
    setLoading(true); setStage(0); setError(null); setPlaying(false); setEnded(false); setCountdown(null);
    setCurrent(0); setDuration(0); setQualities([]); setQuality("auto"); qualityRef.current = null;

    const fail = (m: string) => {
      if (destroyed) return;
      setError(m); setLoading(false);
      cbRef.current.onFail?.(m);
    };
    const onMeta = () => {
      if (destroyed) return;
      const d = Number.isFinite(video.duration) ? video.duration : 0;
      setDuration(d);
      setStage(2); setLoading(false); setError(null);
      video.playbackRate = speedRef.current;
      // resume where the learner stopped
      const key = cbRef.current.resumeKey;
      const saved = key ? parseFloat(store.get(`ac:pos:${key}`) ?? "") : NaN;
      if (saved > 8 && d > 0 && d - saved > 15) {
        video.currentTime = saved;
        setCurrent(saved);
        toast(`Resumed from ${fmt(saved)}`);
      }
      // start playing; if the browser blocks sound-autoplay, retry muted so the video never stays frozen
      const tryPlay = video.play();
      if (tryPlay && typeof tryPlay.catch === "function") {
        tryPlay.catch(() => {
          video.muted = true; setMuted(true);
          video.play().catch(() => { /* user taps play */ });
        });
      }
    };
    const onTime = () => {
      if (destroyed) return;
      if (!scrubbing.current) setCurrent(video.currentTime);
      const b = video.buffered;
      setBufferedEnd(b.length ? b.end(b.length - 1) : 0);
      cbRef.current.onPosition?.(video.currentTime);
      const key = cbRef.current.resumeKey;
      if (key && Math.abs(video.currentTime - lastSaved.current) >= 4) {
        lastSaved.current = video.currentTime;
        store.set(`ac:pos:${key}`, String(Math.floor(video.currentTime)));
      }
    };
    const onPlay = () => { if (!destroyed) { setPlaying(true); setEnded(false); setCountdown(null); } };
    const onPause = () => !destroyed && setPlaying(false);
    const onWait = () => !destroyed && setBuffering(true);
    const onCan = () => !destroyed && setBuffering(false);
    const onEnd = () => {
      if (destroyed) return;
      setEnded(true); setControls(true);
      const key = cbRef.current.resumeKey;
      if (key) store.del(`ac:pos:${key}`);
      cbRef.current.onEnded?.();
    };
    const onErr = () => {
      if (managed || destroyed) return;
      fail("This browser could not play the video on our player.");
    };
    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWait);
    video.addEventListener("playing", onCan);
    video.addEventListener("canplay", onCan);
    video.addEventListener("ended", onEnd);
    video.addEventListener("error", onErr);

    (async () => {
      try {
        setStage(1);
        if (stream.kind === "hls") {
          const Hls = (await import("hls.js")).default;
          if (destroyed) return;
          if (Hls.isSupported()) {
            managed = true;
            const hls = new Hls({ enableWorker: true, lowLatencyMode: false, maxBufferLength: 40, startLevel: 0, capLevelToPlayerSize: false, startFragPrefetch: true, manifestLoadingTimeOut: 8000, manifestLoadingMaxRetry: 2, levelLoadingTimeOut: 8000, fragLoadingTimeOut: 15000 });
            dispose = () => hls.destroy();
            qualityRef.current = (id) => { hls.nextLevel = id === "auto" ? -1 : Number(id); };
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              if (destroyed) return;
              const list = hls.levels
                .map((l, i) => ({ id: String(i), h: l.height || 0, label: l.height ? `${l.height}p` : `${Math.round(l.bitrate / 1000)} kbps` }))
                .sort((a, b) => b.h - a.h);
              setQualities(list.map(({ id, label }) => ({ id, label })));
            });
            let net = 0, med = 0;
            hls.on(Hls.Events.ERROR, (_e, data) => {
              if (destroyed || !data.fatal) return;
              if (data.type === Hls.ErrorTypes.NETWORK_ERROR && net++ < 2) hls.startLoad();
              else if (data.type === Hls.ErrorTypes.MEDIA_ERROR && med++ < 2) hls.recoverMediaError();
              else fail("The stream could not be loaded on our player.");
            });
            hls.loadSource(stream.url);
            hls.attachMedia(video);
          } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
            video.src = stream.url; video.load();
          } else fail("HLS is not supported in this browser.");
        } else if (stream.kind === "dash") {
          const { MediaPlayer } = await import("dashjs");
          if (destroyed) return;
          managed = true;
          const p = MediaPlayer().create();
          dispose = () => p.reset();
          p.on(MediaPlayer.events.ERROR, () => fail("The DASH stream could not be loaded on our player."));
          qualityRef.current = (id) => {
            p.updateSettings({ streaming: { abr: { autoSwitchBitrate: { video: id === "auto" } } } });
            if (id !== "auto") p.setRepresentationForTypeById("video", id);
          };
          p.on(MediaPlayer.events.STREAM_INITIALIZED, () => {
            if (destroyed) return;
            const list = p.getRepresentationsByType("video")
              .map((r) => ({ id: r.id, h: r.height || 0, label: r.height ? `${r.height}p` : `${Math.round(r.bitrateInKbit)} kbps` }))
              .sort((a, b) => b.h - a.h);
            setQualities(list.map(({ id, label }) => ({ id, label })));
          });
          p.initialize(video, undefined, false);
          if (stream.clearKey && stream.clearKid) {
            p.setProtectionData({ "org.w3.clearkey": { clearkeys: { [stream.clearKid]: stream.clearKey } } });
          }
          p.attachSource(stream.url);
        } else {
          video.src = stream.url; video.load();
        }
      } catch {
        fail("Could not start our player.");
      }
    })();

    // safety net: nothing happened for 40s -> hand over to backup
    const wd = setTimeout(() => { if (!destroyed && video.readyState === 0) fail("Our player took too long to start."); }, 22000);
    // second net: metadata arrived but no frame/data ever decoded
    const wd2 = setTimeout(() => { if (!destroyed && video.readyState < 2 && !video.paused) fail("The video could not start on our player."); }, 35000);

    return () => {
      destroyed = true;
      clearTimeout(wd); clearTimeout(wd2);
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWait);
      video.removeEventListener("playing", onCan);
      video.removeEventListener("canplay", onCan);
      video.removeEventListener("ended", onEnd);
      video.removeEventListener("error", onErr);
      qualityRef.current = null;
      dispose?.();
      video.pause(); video.removeAttribute("src"); video.load();
    };
  }, [stream?.url, stream?.kind, stream?.clearKey, stream?.clearKid, stream?.playable, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  /* volume applies to the element once it exists */
  useEffect(() => { const v = videoRef.current; if (v) { v.volume = volume; v.muted = muted; } }, [volume, muted, loading]);

  /* ---- controls auto-hide ---- */
  const poke = useCallback(() => {
    setControls(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setControls(false), 3200);
  }, []);
  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (noteTimer.current) clearTimeout(noteTimer.current);
    if (holdTimer.current) clearTimeout(holdTimer.current);
  }, []);

  useEffect(() => {
    const on = () => setFs(document.fullscreenElement === boxRef.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  /* one-time gesture tip: shown the first time the class goes landscape / fullscreen, never again */
  const showTipOnce = useCallback(() => {
    if (store.get("ac:tip-seen") === "1") return;
    store.set("ac:tip-seen", "1");
    setTip(true);
  }, []);
  useEffect(() => { if (fs) showTipOnce(); }, [fs, showTipOnce]);
  useEffect(() => {
    const mq = window.matchMedia("(orientation: landscape)");
    const on = () => { if (mq.matches && window.innerHeight < 600) showTipOnce(); };
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, [showTipOnce]);
  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(false), 7000);
    return () => clearTimeout(t);
  }, [tip]);

  /* ---- up-next countdown ---- */
  useEffect(() => {
    if (!ended || !hasNext || !autoNext) { setCountdown(null); return; }
    setCountdown(5);
    const t = setInterval(() => {
      setCountdown((c) => {
        if (c === null) return null;
        if (c <= 1) { clearInterval(t); setTimeout(() => cbRef.current.onNext?.(), 0); return 0; }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [ended, hasNext, autoNext]);

  /* ---- actions ---- */
  const togglePlay = useCallback(() => {
    const v = videoRef.current; if (!v) return;
    if (v.ended) { v.currentTime = 0; }
    if (v.paused || v.ended) void v.play().catch((e: unknown) => { if (!(e instanceof DOMException && e.name === "AbortError")) setError("Playback could not start."); });
    else v.pause();
  }, []);
  const seekDelta = useCallback((d: number) => {
    const v = videoRef.current; if (!v || v.readyState === 0) return;
    const end = Number.isFinite(v.duration) ? v.duration : v.currentTime + d;
    v.currentTime = Math.min(end, Math.max(0, v.currentTime + d));
    setCurrent(v.currentTime);
  }, []);
  const seekTo = useCallback((t: number) => {
    const v = videoRef.current; if (!v || v.readyState === 0) return;
    v.currentTime = Math.max(0, t); setCurrent(v.currentTime);
  }, []);
  const toggleMute = () => { setMuted((m) => !m); };
  const changeVolume = (x: number) => { setVolume(x); setMuted(x === 0); store.set("ac:volume", String(x)); };
  const setRate = (r: number, silent = false) => {
    const v = Math.min(3, Math.max(0.25, Math.round(r * 100) / 100));
    if (videoRef.current) videoRef.current.playbackRate = v;
    setSpeed(v);
    store.set("ac:speed", String(v));
    if (!silent) toast(rateLabel(v));
  };
  const toggleFs = () => {
    const el = boxRef.current; if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else if (el.requestFullscreen) void el.requestFullscreen().catch(() => {});
    else (videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  };
  const toggleRotate = async () => {
    const el = boxRef.current; if (!el) return;
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    if (rotated) {
      try { o?.unlock?.(); } catch { /* ignore */ }
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
      setRotated(false);
      return;
    }
    try { await el.requestFullscreen?.(); await o?.lock?.("landscape"); } catch { /* iPhone etc. */ }
    setRotated(true);
  };
  const togglePiP = async () => {
    const v = videoRef.current; if (!v) return;
    try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else await v.requestPictureInPicture(); } catch { /* unsupported */ }
  };
  const setAuto = (on: boolean) => { setAutoNext(on); store.set("ac:autonext", on ? "1" : "0"); };

  /* ---- surface gestures ----
     tap = show/hide controls · double tap left/right = ∓10s · press & hold = 2x */
  const onSurfaceDown = () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => {
      const v = videoRef.current;
      if (!v || v.paused) return;
      holdActive.current = true;
      v.playbackRate = Math.max(2, speedRef.current);
      setHoldFast(true);
    }, 480);
  };
  const onSurfaceUp = () => {
    if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null; }
    if (holdActive.current) {
      holdActive.current = false;
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 80);
      if (videoRef.current) videoRef.current.playbackRate = speedRef.current;
      setHoldFast(false);
    }
  };
  const onSurfaceTap = (e: React.MouseEvent) => {
    if (suppressClick.current) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const side: "l" | "r" = e.clientX - rect.left < rect.width / 2 ? "l" : "r";
    const now = Date.now();
    if (lastTap.current && now - lastTap.current.t < 300 && lastTap.current.side === side) {
      seekDelta(side === "l" ? -10 : 10);
      setFlash({ side, k: now });
      setTimeout(() => setFlash(null), 650);
      lastTap.current = null;
      poke();
      return;
    }
    lastTap.current = { t: now, side };
    if (controls && playing) setControls(false);
    else poke();
  };

  /* keyboard */
  const onKey = (e: React.KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "k") { e.preventDefault(); togglePlay(); }
    else if (k === "arrowleft" || k === "j") { e.preventDefault(); seekDelta(-10); setFlash({ side: "l", k: Date.now() }); setTimeout(() => setFlash(null), 650); }
    else if (k === "arrowright" || k === "l") { e.preventDefault(); seekDelta(10); setFlash({ side: "r", k: Date.now() }); setTimeout(() => setFlash(null), 650); }
    else if (k === "arrowup") { e.preventDefault(); changeVolume(Math.min(1, volume + 0.1)); toast(`Volume ${Math.round(Math.min(1, volume + 0.1) * 100)}%`); }
    else if (k === "arrowdown") { e.preventDefault(); changeVolume(Math.max(0, volume - 0.1)); toast(`Volume ${Math.round(Math.max(0, volume - 0.1) * 100)}%`); }
    else if (k === "f") toggleFs();
    else if (k === "m") toggleMute();
    else if (k === "p") void togglePiP();
    else if (k === ">" || (k === "." && e.shiftKey)) setRate(speed + 0.25);
    else if (k === "<" || (k === "," && e.shiftKey)) setRate(speed - 0.25);
    else if (/^[0-9]$/.test(k) && duration) seekTo((Number(k) / 10) * duration);
    else return;
    poke();
  };

  const shown = scrub ?? current;
  const pct = duration ? Math.min(100, (shown / duration) * 100) : 0;
  const bufPct = duration ? Math.min(100, (bufferedEnd / duration) * 100) : 0;
  const showControls = controls || !playing || sheet !== null || scrub !== null;
  const VolIcon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const qualityLabel = quality === "auto" ? "Auto" : qualities.find((q) => q.id === quality)?.label ?? "Auto";

  const sheetTarget = typeof document === "undefined" ? null : fs ? boxRef.current : document.body;

  return (
    <div
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKey}
      onMouseMove={poke}
      className="group relative aspect-video w-full min-w-0 select-none overflow-hidden rounded-none bg-black outline-none sm:rounded-2xl"
      style={{ boxShadow: "0 12px 40px rgba(20,12,80,.35)" }}
    >
      <video ref={videoRef} playsInline className="absolute inset-0 h-full w-full object-contain" />
      <div
        className="absolute inset-0 z-[5]"
        onClick={onSurfaceTap}
        onPointerDown={onSurfaceDown}
        onPointerUp={onSurfaceUp}
        onPointerLeave={onSurfaceUp}
        onPointerCancel={onSurfaceUp}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* watermark */}
      <div className="pointer-events-none absolute right-3 top-3 z-[6] flex items-center gap-1.5 rounded-full bg-black/45 py-1 pl-1 pr-2.5 opacity-80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BRAND_LOGO} alt="" className="h-5 w-5 rounded-full object-cover" />
        <span className="text-[10px] font-bold text-white/90">{BRAND_NAME}</span>
      </div>

      {/* double-tap ripple */}
      {flash && (
        <div key={flash.k} className={`ac-pop pointer-events-none absolute inset-y-0 z-20 flex w-[34%] items-center justify-center ${flash.side === "l" ? "left-0 rounded-r-[50%]" : "right-0 rounded-l-[50%]"} bg-white/15`}>
          <div className="flex flex-col items-center gap-1 text-white">
            {flash.side === "l" ? <RotateCcw className="h-6 w-6" /> : <RotateCw className="h-6 w-6" />}
            <span className="text-xs font-bold">10 seconds</span>
          </div>
        </div>
      )}

      {/* hold for 2x badge */}
      {holdFast && (
        <div className="ac-pop pointer-events-none absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-xs font-bold text-white">
          <FastForward className="h-3.5 w-3.5" style={{ color: ACCENT_SOFT }} /> 2x speed
        </div>
      )}

      {/* one-time tip popup */}
      {tip && (
        <div data-controls className="ac-fade absolute inset-0 z-[40] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]" onClick={() => setTip(false)}>
          <div className="ac-pop w-full max-w-[340px] rounded-2xl border border-white/10 bg-[#15151F] p-4 text-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-[15px] font-extrabold">Player tips</p>
            <ul className="mt-2.5 space-y-1.5 text-[13px] leading-snug text-white/80">
              <li>Double-tap left / right: 10 seconds back / forward</li>
              <li>Press &amp; hold: 2x speed</li>
              <li>Keys: Space, J / L, F, M</li>
            </ul>
            <button onClick={() => setTip(false)} className="mt-3.5 h-10 w-full cursor-pointer rounded-xl text-sm font-bold text-white" style={{ background: ACCENT }}>Got it</button>
          </div>
        </div>
      )}

      {/* small toast (speed / volume / resumed) */}
      {note && !holdFast && (
        <div key={note.k} className="ac-pop pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-black/70 px-3.5 py-1.5 text-xs font-bold text-white">{note.text}</div>
      )}

      {(loading || resolving) && !error && <Loader stage={resolving ? 0 : stage} title={title} />}

      {buffering && !loading && !error && !ended && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="ac-spin h-12 w-12 rounded-full border-[3px] border-white/20" style={{ borderTopColor: ACCENT }} />
        </div>
      )}

      {/* error: compact panel that fits any player height */}
      {error && (
        <div data-controls className="absolute inset-0 z-30 flex overflow-y-auto bg-[radial-gradient(120%_90%_at_50%_0%,#1F1A52_0%,#0B0B12_70%)] p-4 text-center">
          <div className="m-auto flex w-full max-w-[22rem] flex-col items-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-400/30 bg-red-500/10 text-red-300"><AlertCircle className="h-5 w-5" /></div>
            <h4 className="mt-2 text-[15px] font-extrabold text-white">Video abhi load nahi hua</h4>
            <p className="mt-1 line-clamp-3 text-[12px] leading-snug text-zinc-300">{error}</p>
            <div className="mt-3 grid w-full grid-cols-2 gap-2">
              <button
                onClick={() => { setError(null); if (onRetryStream) onRetryStream(); else setAttempt((a) => a + 1); }}
                className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl text-[12.5px] font-extrabold text-white active:scale-[0.98]"
                style={{ background: `linear-gradient(135deg, ${ACCENT}, #5A4BDA)` }}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry
              </button>
              {onOpenBackup ? (
                <button onClick={onOpenBackup} className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 text-[12.5px] font-bold text-white active:scale-[0.98]">
                  <MonitorPlay className="h-3.5 w-3.5" /> Backup player
                </button>
              ) : <span />}
            </div>
            {stream?.diag && <p className="mt-2 break-words font-mono text-[10px] leading-snug text-zinc-500">Code: {stream.diag}</p>}
            {stream?.diagUrl && (
              <a href={stream.diagUrl} target="_blank" rel="noopener noreferrer" className="mt-2 text-[10.5px] font-semibold text-zinc-500 underline underline-offset-2">Technical details</a>
            )}
          </div>
        </div>
      )}

      {/* top bar: title + slides */}
      {!error && !loading && (
        <div data-controls className={`absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/80 to-transparent px-3 pb-8 pt-3 transition-opacity duration-300 sm:px-4 ${showControls ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          <div className="flex items-start gap-2 pr-28">
            {notes && notes.length > 0 && (
              <button onClick={() => setSlides((s) => !s)} className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:bg-white/25">
                <FileText className="h-3.5 w-3.5" /> Slides <span className="rounded-full bg-white/20 px-1.5 text-[10px]">{notes.length}</span>
              </button>
            )}
            <p className="line-clamp-1 min-w-0 flex-1 pt-1 text-[13px] font-semibold text-white/90">{title}</p>
          </div>
          {slides && notes && (
            <div className="ac-pop mt-2 w-64 max-w-[80vw] overflow-hidden rounded-2xl border border-white/10 bg-[#15151F] shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
                <span className="text-xs font-bold text-white/90">Lecture Slides</span>
                <button onClick={() => setSlides(false)} className="cursor-pointer text-white/60"><X className="h-3.5 w-3.5" /></button>
              </div>
              <div className="max-h-56 overflow-y-auto">
                {notes.map((n) => (
                  <button key={n.id} onClick={() => onOpenNote?.(n.url, n.name)} className="flex w-full cursor-pointer items-center gap-2.5 border-b border-white/5 px-3 py-2.5 text-left last:border-0 hover:bg-white/5">
                    <FileText className="h-4 w-4 shrink-0" style={{ color: ACCENT_SOFT }} />
                    <span className="line-clamp-1 text-[12px] font-medium text-white/85">{n.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* centre cluster: −10 · play/pause · +10 */}
      {!loading && !resolving && !error && !ended && (
        <div data-controls className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-7 transition-opacity duration-300 sm:gap-10 ${showControls && !buffering ? "opacity-100" : "opacity-0"}`}>
          <button onClick={() => { seekDelta(-10); poke(); }} className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 active:scale-90 sm:h-12 sm:w-12" aria-label="Back 10 seconds"><RotateCcw className="h-5 w-5" /></button>
          <button onClick={() => { togglePlay(); poke(); }} className="pointer-events-auto flex h-16 w-16 cursor-pointer items-center justify-center rounded-full text-white shadow-2xl transition hover:scale-105 active:scale-95 sm:h-[72px] sm:w-[72px]" style={{ background: `linear-gradient(135deg,#5A4BDA,${ACCENT})` }} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="h-8 w-8 fill-current" /> : <Play className="ml-1 h-8 w-8 fill-current" />}
          </button>
          <button onClick={() => { seekDelta(10); poke(); }} className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition hover:bg-black/65 active:scale-90 sm:h-12 sm:w-12" aria-label="Forward 10 seconds"><RotateCw className="h-5 w-5" /></button>
        </div>
      )}

      {/* end card: replay / up next */}
      {ended && !error && (
        <div data-controls className="ac-fade absolute inset-0 z-[25] flex flex-col items-center justify-center gap-4 bg-black/80 p-4 text-center backdrop-blur-sm">
          {hasNext ? (
            <>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: ACCENT_SOFT }}>Up next</p>
              <p className="line-clamp-2 max-w-md text-base font-bold text-white sm:text-lg">{nextTitle}</p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button onClick={() => onNext?.()} className="relative flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold text-white shadow-lg" style={{ background: `linear-gradient(135deg,#5A4BDA,${ACCENT})` }}>
                  <SkipForward className="h-4 w-4 fill-current" /> Play now{countdown !== null && countdown > 0 ? ` · ${countdown}s` : ""}
                </button>
                <button onClick={togglePlay} className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-bold text-white"><Repeat className="h-4 w-4" /> Replay</button>
              </div>
              {countdown !== null && countdown > 0 && (
                <button onClick={() => setAuto(false)} className="cursor-pointer text-xs font-semibold text-white/60 underline">Cancel autoplay</button>
              )}
            </>
          ) : (
            <>
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400"><Check className="h-7 w-7" strokeWidth={3} /></div>
              <p className="text-base font-bold text-white">Class complete</p>
              <button onClick={togglePlay} className="flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold text-white" style={{ background: ACCENT }}><Repeat className="h-4 w-4" /> Replay</button>
            </>
          )}
        </div>
      )}

      {/* bottom controls */}
      {!error && !loading && (
        <div data-controls className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black via-black/70 to-transparent px-3 pb-2 pt-10 transition-opacity duration-300 sm:px-4 ${showControls ? "opacity-100" : "pointer-events-none opacity-0"}`}>
          {/* seek bar */}
          <div
            className="relative flex h-6 items-center"
            onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHoverPct(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))); }}
            onPointerLeave={() => setHoverPct(null)}
          >
            <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-white/20 transition-all group-hover:h-[5px]">
              <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${bufPct}%` }} />
              <div className="absolute inset-y-0 left-0" style={{ width: `${pct}%`, background: `linear-gradient(90deg,#5A4BDA,${ACCENT})` }} />
            </div>
            <input
              type="range" min={0} max={duration || 100} step="any" value={shown} aria-label="Seek" tabIndex={-1}
              className="ac-seek relative h-6 w-full cursor-pointer opacity-0"
              onPointerDown={() => { scrubbing.current = true; }}
              onKeyDown={(e) => { if (e.key.startsWith("Arrow")) e.preventDefault(); }}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (scrubbing.current) setScrub(val);
                else seekTo(val);
                poke();
              }}
              onPointerUp={(e) => {
                const val = Number((e.target as HTMLInputElement).value);
                scrubbing.current = false; setScrub(null); seekTo(val);
              }}
              onPointerCancel={() => { scrubbing.current = false; setScrub(null); }}
            />
            <div className="pointer-events-none absolute -ml-[7px] h-3.5 w-3.5 rounded-full bg-white shadow-md ring-2 transition-transform group-hover:scale-110" style={{ left: `${pct}%`, ["--tw-ring-color" as string]: ACCENT } as React.CSSProperties} />
            {(hoverPct !== null || scrub !== null) && duration > 0 && (
              <div className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded-md bg-black/85 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-white" style={{ left: `${scrub !== null ? pct : hoverPct}%` }}>
                {fmt(scrub !== null ? scrub : ((hoverPct ?? 0) / 100) * duration)}
              </div>
            )}
          </div>

          <div className="mt-0.5 flex items-center justify-between gap-1 text-xs text-white">
            <div className="flex min-w-0 items-center gap-0.5 sm:gap-1.5">
              <button onClick={togglePlay} className="cursor-pointer rounded-lg p-2 hover:bg-white/15" aria-label={playing ? "Pause" : "Play"}>
                {playing ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              </button>
              {hasNext && (
                <button onClick={() => onNext?.()} className="hidden cursor-pointer rounded-lg p-2 text-zinc-200 hover:bg-white/15 sm:inline-flex" aria-label="Next class"><SkipForward className="h-4 w-4 fill-current" /></button>
              )}
              <div className="hidden items-center gap-1 sm:flex">
                <button onClick={toggleMute} className="cursor-pointer rounded-lg p-2 text-zinc-200 hover:bg-white/15" aria-label="Mute"><VolIcon className={`h-4 w-4 ${muted || volume === 0 ? "text-red-400" : ""}`} /></button>
                <input type="range" min={0} max={1} step={0.05} value={muted ? 0 : volume} onChange={(e) => changeVolume(parseFloat(e.target.value))} aria-label="Volume" className="h-1 w-16 cursor-pointer" style={{ accentColor: ACCENT }} />
              </div>
              <span className="ml-1 whitespace-nowrap font-mono text-[10.5px] tabular-nums text-zinc-200 sm:text-[11.5px]">{fmt(shown)} / {fmt(duration)}</span>
            </div>
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <button onClick={() => setSheet("speed")} className="inline-flex cursor-pointer items-center rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold tabular-nums hover:bg-white/20" aria-label="Playback speed">{rateLabel(speed)}</button>
              <button onClick={() => setSheet("main")} className="inline-flex cursor-pointer items-center gap-1 rounded-lg p-2 hover:bg-white/15" aria-label="Settings">
                <Settings className="h-[18px] w-[18px]" />
                {quality !== "auto" && <span className="hidden rounded bg-white/15 px-1 text-[9px] font-extrabold sm:inline">{qualityLabel}</span>}
              </button>
              <button onClick={toggleRotate} className={`inline-flex cursor-pointer items-center rounded-lg p-2 ${rotated ? "text-white" : "text-zinc-200 hover:bg-white/15"}`} style={rotated ? { background: ACCENT } : undefined} aria-label="Rotate screen"><Smartphone className="h-4 w-4 -rotate-90" /></button>
              <button onClick={togglePiP} className="hidden cursor-pointer rounded-lg p-2 text-zinc-200 hover:bg-white/15 sm:inline-flex" aria-label="Picture in picture"><PictureInPicture2 className="h-4 w-4" /></button>
              <button onClick={toggleFs} className="cursor-pointer rounded-lg p-2 text-zinc-200 hover:bg-white/15" aria-label="Fullscreen">{fs ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}</button>
            </div>
          </div>
        </div>
      )}

      {/* Settings sheet: rendered OUTSIDE the video box (body, or the box itself in fullscreen)
          so it always sits above the page and never gets clipped or overlapped by the playlist. */}
      {sheet && sheetTarget &&
        createPortal(
          <div className={fs ? "absolute inset-0 z-[60] flex items-end justify-center sm:items-center" : "fixed inset-0 z-[200] flex items-end justify-center sm:items-center"} role="dialog" aria-modal="true" aria-label="Player settings" onClick={() => setSheet(null)}>
            <div className="ac-fade absolute inset-0 bg-black/60 backdrop-blur-[2px]" />
            <div onClick={(e) => e.stopPropagation()} className="ac-sheet-c relative max-h-[86vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-[#16162A] pb-[max(12px,env(safe-area-inset-bottom))] text-white shadow-2xl ring-1 ring-white/10 sm:rounded-3xl">
              <div className="mx-auto mb-1 mt-2.5 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

              {sheet === "main" && (
                <div className="py-2">
                  <div className="flex items-center justify-between px-6 pb-2 pt-2">
                    <h3 className="text-[15px] font-extrabold">Player settings</h3>
                    <button onClick={() => setSheet(null)} aria-label="Close" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10"><X className="h-4 w-4" /></button>
                  </div>
                  {[
                    { Icon: SlidersHorizontal, label: "Quality", value: qualityLabel, go: "quality" as const },
                    { Icon: Gauge, label: "Playback speed", value: rateLabel(speed), go: "speed" as const },
                  ].map(({ Icon, label, value, go }) => (
                    <button key={label} onClick={() => setSheet(go)} className="flex w-full cursor-pointer items-center gap-4 px-6 py-3.5 text-left active:bg-white/5 hover:bg-white/5">
                      <Icon className="h-5 w-5 shrink-0" style={{ color: ACCENT_SOFT }} />
                      <span className="flex-1 text-[15px] font-semibold">{label}</span>
                      <span className="text-[14px] text-white/60">{value}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-white/35" />
                    </button>
                  ))}
                  {onNext && (
                    <button onClick={() => setAuto(!autoNext)} className="flex w-full cursor-pointer items-center gap-4 px-6 py-3.5 text-left hover:bg-white/5">
                      <PlayCircle className="h-5 w-5 shrink-0" style={{ color: ACCENT_SOFT }} />
                      <span className="flex-1 text-[15px] font-semibold">Autoplay next class</span>
                      <span className="relative h-6 w-11 rounded-full transition" style={{ background: autoNext ? ACCENT : "rgba(255,255,255,.2)" }}>
                        <span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: autoNext ? 22 : 2 }} />
                      </span>
                    </button>
                  )}
                </div>
              )}

              {sheet === "quality" && (
                <div className="pb-2">
                  <button onClick={() => setSheet("main")} className="flex cursor-pointer items-center gap-2 px-4 py-3.5 text-[15px] font-extrabold"><ChevronLeft className="h-5 w-5" /> Quality</button>
                  {[{ id: "auto", label: "Auto" }, ...qualities].map((o) => (
                    <button key={o.id} onClick={() => { qualityRef.current?.(o.id); setQuality(o.id); setSheet(null); }} className="flex w-full cursor-pointer items-center justify-between px-6 py-3.5 text-left text-[15px] hover:bg-white/5">
                      <span className={quality === o.id ? "font-extrabold" : "font-medium text-white/80"}>{o.label}</span>
                      {quality === o.id && <Check className="h-4 w-4" style={{ color: ACCENT_SOFT }} />}
                    </button>
                  ))}
                  {qualities.length === 0 && <p className="px-6 pb-3 text-xs text-white/50">Only automatic quality is available for this video.</p>}
                </div>
              )}

              {sheet === "speed" && (
                <div className="pb-3">
                  <button onClick={() => setSheet("main")} className="flex cursor-pointer items-center gap-2 px-4 py-3.5 text-[15px] font-extrabold"><ChevronLeft className="h-5 w-5" /> Playback speed</button>
                  <p className="py-1 text-center text-4xl font-extrabold tabular-nums">{rateLabel(speed)}</p>
                  <div className="flex items-center gap-3 px-6 pt-2">
                    <button onClick={() => setRate(speed - 0.05, true)} aria-label="Slower" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10"><Minus className="h-4 w-4" /></button>
                    <input type="range" min={0.25} max={3} step={0.05} value={speed} onChange={(e) => setRate(parseFloat(e.target.value), true)} aria-label="Playback speed" className="flex-1 cursor-pointer" style={{ accentColor: ACCENT }} />
                    <button onClick={() => setRate(speed + 0.05, true)} aria-label="Faster" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white/10"><Plus className="h-4 w-4" /></button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 px-5 pt-4 sm:grid-cols-5">
                    {SPEED_PRESETS.map((v) => (
                      <button key={v} onClick={() => { setRate(v, true); setSheet(null); }} className={`h-10 cursor-pointer rounded-full border text-sm font-bold ${Math.abs(speed - v) < 0.001 ? "border-transparent text-white" : "border-white/15 text-white/80 hover:bg-white/5"}`} style={Math.abs(speed - v) < 0.001 ? { background: ACCENT } : undefined}>{v === 1 ? "Normal" : `${v}x`}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>,
          sheetTarget
        )}
    </div>
  );
}

/** Backup player popup: only shown when our own player could not play the class. */
export function BackupPlayerPopup({
  embedSrc,
  title,
  reason,
  auto,
  onClose,
  onRetry,
}: {
  embedSrc: string;
  title: string;
  reason?: string;
  /** opened automatically after the main signer failed, not by a user tap */
  auto?: boolean;
  onClose: () => void;
  onRetry: () => void;
}) {
  const [useBackup, setUseBackup] = useState(true);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    const t = setTimeout(() => setSlow(true), 9000);
    return () => clearTimeout(t);
  }, [embedSrc]);
  return (
    <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Backup player">
      <div className="ac-pop w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#15151F] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BRAND_LOGO} alt="" className="h-9 w-9 rounded-full object-cover" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-sm font-bold text-white">Backup Player</p>
            <p className="truncate text-[11px] text-zinc-400">{title}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-white/80 hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
        {auto && (
          <p className="border-b border-white/10 bg-amber-400/10 px-4 py-2 text-[11px] font-semibold leading-relaxed text-amber-200">
            Main player signer se connect nahi ho paya, isliye backup server par switch kar diya gaya hai.
          </p>
        )}
        {useBackup ? (
          <>
          <div className="relative aspect-video w-full bg-black">
            <iframe key={embedSrc} src={embedSrc} title={title || "Backup player"} className="absolute inset-0 h-full w-full border-0" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen onLoad={() => setSlow(false)} />
          </div>
          <p className="border-t border-white/10 px-4 py-2.5 text-[11px] leading-relaxed text-zinc-400">Backup server par har batch nahi hota. &ldquo;Batch unavailable&rdquo; dikhe to us batch ka backup nahi hai: neeche Retry karo ya main player dobara try karo.</p>
          {slow && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 text-xs text-zinc-300">
              <span>Backup player not loading? Open it in a new tab.</span>
              <span className="flex gap-2">
                <a href={embedSrc} target="_blank" rel="noopener noreferrer" className="rounded-lg px-3 py-1.5 font-bold text-white" style={{ background: ACCENT }}>Open in new tab</a>
                <button onClick={onRetry} className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-bold text-white">Retry</button>
              </span>
            </div>
          )}
          </>
        ) : (
          <div className="flex flex-col items-center px-6 py-8 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border bg-white/5" style={{ borderColor: `${ACCENT}55`, color: ACCENT_SOFT }}><MonitorPlay className="h-6 w-6" /></div>
            <h3 className="text-lg font-bold text-white">{BRAND_NAME} player is unable to play this class</h3>
            <p className="mt-1 max-w-md text-xs text-zinc-400">{reason || "The stream could not be started."} Backup player me ye class chal sakti hai.</p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button onClick={() => setUseBackup(true)} className="flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold text-white" style={{ background: ACCENT }}><Play className="h-4 w-4 fill-current" /> Play in Backup Player</button>
              <button onClick={onRetry} className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-bold text-white"><RefreshCw className="h-4 w-4" /> Try my player again</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
