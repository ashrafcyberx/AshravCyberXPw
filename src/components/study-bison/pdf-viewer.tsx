"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Maximize,
  Minimize,
  AlertCircle,
  FileText,
  Minus,
  Plus,
} from "lucide-react";
import { useApp } from "@/lib/store";
import { pdfDownloadHref, pdfViewHref } from "@/lib/pdf";

type PdfPage = {
  getViewport: (o: { scale: number }) => { width: number; height: number };
  render: (o: unknown) => { promise: Promise<void>; cancel: () => void };
};
type PdfDoc = { numPages: number; getPage: (n: number) => Promise<PdfPage>; destroy: () => void };

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 3;

export function PdfViewerView() {
  const { back } = useApp();
  const appState = useApp();
  const url = appState.videoId || "";
  const title = (appState.lectureTitle || "PDF Document").replace(/\.pdf$/i, "");

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);
  const pdfDocRef = useRef<PdfDoc | null>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const [loading, setLoading] = useState(true);
  const [rendering, setRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  // zoom 1 = page fits the screen width; the rest is a multiplier on top of that
  const [zoom, setZoom] = useState(1);
  const [boxW, setBoxW] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onFs = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // follow the available width (rotation, fullscreen, window resize)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setBoxW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const renderPage = useCallback(async (page: PdfPage, z: number, width: number) => {
    const canvas = canvasRef.current;
    if (!canvas || width <= 0) return;
    const base = page.getViewport({ scale: 1 });
    const fit = Math.max(120, width - 16) / base.width;
    const viewport = page.getViewport({ scale: fit * z });

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // sharp on phones, but keep the canvas within a safe memory size
    let outputScale = Math.min(window.devicePixelRatio || 1, 2.5);
    const maxPixels = 16_000_000;
    while (viewport.width * viewport.height * outputScale * outputScale > maxPixels && outputScale > 1) outputScale -= 0.25;

    try { renderTaskRef.current?.cancel(); } catch { /* noop */ }
    canvas.width = Math.floor(viewport.width * outputScale);
    canvas.height = Math.floor(viewport.height * outputScale);
    canvas.style.width = `${Math.floor(viewport.width)}px`;
    canvas.style.height = `${Math.floor(viewport.height)}px`;

    const task = page.render({
      canvasContext: ctx,
      viewport,
      transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined,
    });
    renderTaskRef.current = task;
    await task.promise;
  }, []);

  useEffect(() => {
    if (!url) {
      setError("No PDF URL provided.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPageNum(1);
    setZoom(1);

    // Route through our proxy to avoid CORS issues with remote PDFs
    const proxyUrl = pdfViewHref(url);

    (async () => {
      try {
        const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/legacy/build/pdf.worker.mjs",
          import.meta.url
        ).toString();
        const loadingTask = pdfjsLib.getDocument({ url: proxyUrl });
        const pdf = (await loadingTask.promise) as unknown as PdfDoc;
        if (cancelled) return;

        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setLoading(false);
      } catch {
        if (!cancelled) {
          setError("Could not load this PDF. It may be unavailable right now.");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      try { renderTaskRef.current?.cancel(); } catch { /* noop */ }
      if (pdfDocRef.current) {
        try { pdfDocRef.current.destroy(); } catch { /* noop */ }
        pdfDocRef.current = null;
      }
    };
  }, [url]);

  // draw the current page whenever page / zoom / width changes
  useEffect(() => {
    const pdf = pdfDocRef.current;
    if (!pdf || loading || error || boxW <= 0) return;

    let cancelled = false;
    setRendering(true);
    (async () => {
      try {
        const page = await pdf.getPage(pageNum);
        if (cancelled) return;
        await renderPage(page, zoom, boxW);
        if (!cancelled) setRendering(false);
      } catch {
        /* a cancelled render is expected when the user keeps tapping */
      }
    })();

    return () => { cancelled = true; };
  }, [pageNum, zoom, boxW, loading, error, numPages, renderPage]);

  const goTo = (n: number) => {
    const next = Math.min(Math.max(1, n), numPages);
    if (next === pageNum) return;
    setPageNum(next);
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  };
  const zoomIn = () => setZoom((z) => Math.min(+(z + 0.25).toFixed(2), MAX_ZOOM));
  const zoomOut = () => setZoom((z) => Math.max(+(z - 0.25).toFixed(2), MIN_ZOOM));

  // swipe left / right to change page (only when the page is not zoomed in)
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || zoom > 1.01) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) goTo(pageNum + (dx < 0 ? 1 : -1));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === "PageDown") goTo(pageNum + 1);
      else if (e.key === "ArrowLeft" || e.key === "PageUp") goTo(pageNum - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const toggleFullscreen = () => {
    const el = rootRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.();
  };

  if (!url) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
        <AlertCircle className="text-muted-foreground" size={32} />
        <p className="text-sm text-muted-foreground">No document was provided to display.</p>
        <button onClick={back} className="mt-2 flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-white/10 px-4 text-sm font-bold text-white">
          <ArrowLeft size={16} /> Back
        </button>
      </main>
    );
  }

  const ready = !loading && !error && numPages > 0;
  const iconBtn = "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/85 transition active:scale-95 active:bg-white/15 disabled:cursor-not-allowed disabled:opacity-35 sm:hover:bg-white/10";

  return (
    <main ref={rootRef} className="fixed inset-0 z-40 flex flex-col bg-[#0B0B12] text-white">
      {/* Top bar */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-white/10 bg-[#12121C] px-2 py-2" style={{ paddingTop: "max(8px, env(safe-area-inset-top))" }}>
        <button onClick={back} aria-label="Back" className={iconBtn}>
          <ArrowLeft size={21} />
        </button>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[14.5px] font-bold">{title}</p>
          <p className="text-[11.5px] font-medium text-white/55">
            {ready ? `Page ${pageNum} of ${numPages}` : "PDF"}
          </p>
        </div>
        <a href={pdfDownloadHref(url, title)} download aria-label="Download PDF" className="flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#6C5CE7] px-3.5 text-[13px] font-bold text-white transition active:scale-95">
          <Download size={17} /> <span className="hidden min-[400px]:inline">Download</span>
        </a>
        <button onClick={toggleFullscreen} aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"} className={iconBtn}>
          {fullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
        </button>
      </div>

      {/* Page area */}
      <div
        ref={scrollRef}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="sb-scroll relative min-h-0 flex-1 overflow-auto bg-[#1A1A26]"
      >
        {loading && (
          <div className="flex flex-col items-center gap-3 py-24">
            <Loader2 className="animate-spin text-[#8E80FF]" size={32} />
            <p className="text-sm text-white/60">Loading document…</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center gap-3 px-6 py-24 text-center">
            <AlertCircle className="text-red-400" size={32} />
            <p className="max-w-md text-sm text-white/85">{error}</p>
            <a href={pdfViewHref(url)} target="_blank" rel="noreferrer" className="flex h-10 items-center gap-2 rounded-xl bg-[#6C5CE7] px-4 text-sm font-bold text-white">
              <FileText size={15} /> Open in new tab
            </a>
          </div>
        )}

        {ready && (
          <div className="mx-auto w-fit p-2">
            <canvas ref={canvasRef} className={`block max-w-none rounded-md bg-white shadow-2xl transition-opacity ${rendering ? "opacity-70" : "opacity-100"}`} />
          </div>
        )}
      </div>

      {/* Bottom bar: pages + zoom */}
      {ready && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#12121C] px-2 py-2" style={{ paddingBottom: "max(8px, env(safe-area-inset-bottom))" }}>
          <div className="flex items-center">
            <button onClick={() => goTo(pageNum - 1)} disabled={pageNum <= 1} className={iconBtn} aria-label="Previous page">
              <ChevronLeft size={22} />
            </button>
            <span className="min-w-[64px] text-center text-[13px] font-bold tabular-nums">
              {pageNum}<span className="font-medium text-white/50"> / {numPages}</span>
            </span>
            <button onClick={() => goTo(pageNum + 1)} disabled={pageNum >= numPages} className={iconBtn} aria-label="Next page">
              <ChevronRight size={22} />
            </button>
          </div>
          <div className="flex items-center">
            <button onClick={zoomOut} disabled={zoom <= MIN_ZOOM} className={iconBtn} aria-label="Zoom out">
              <Minus size={18} />
            </button>
            <button onClick={() => setZoom(1)} className="h-10 min-w-[54px] cursor-pointer rounded-full px-2 text-center text-[12.5px] font-bold tabular-nums text-white/80 active:bg-white/10" aria-label="Fit to screen">
              {zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}
            </button>
            <button onClick={zoomIn} disabled={zoom >= MAX_ZOOM} className={iconBtn} aria-label="Zoom in">
              <Plus size={18} />
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
