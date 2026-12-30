"use client";

/**
 * Tiny in-memory cache + prefetch helpers.
 * - `memGet/memSet`: keeps the last result of a screen so going Back shows it instantly (no skeleton flash).
 * - `fetchDetail/fetchStream`: share one in-flight request between "tap" and the player, so the
 *   lecture details and the stream are already loading while the screen is still opening.
 */
const mem = new Map<string, unknown>();
export const memGet = <T,>(k: string): T | undefined => mem.get(k) as T | undefined;
export const memSet = (k: string, v: unknown) => { mem.set(k, v); };

const jobs = new Map<string, { t: number; p: Promise<unknown> }>();
const TTL = 4 * 60 * 1000;

function once<T>(key: string, run: () => Promise<T>): Promise<T> {
  const hit = jobs.get(key);
  if (hit && Date.now() - hit.t < TTL) return hit.p as Promise<T>;
  const p = run().catch((e) => { jobs.delete(key); throw e; });
  jobs.set(key, { t: Date.now(), p });
  return p;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

export const fetchDetail = (batchId: string, subjectSlug: string, contentId: string): Promise<Json> =>
  once(`d:${batchId}:${subjectSlug}:${contentId}`, () =>
    fetch(`/api/batches/${batchId}/subjects/${encodeURIComponent(subjectSlug)}/schedule/${contentId}`).then((r) => r.json())
  );

export type StreamCtx = { batchId?: string; subjectId?: string; childId?: string };

export const fetchStream = (apiId: string, url?: string, fresh = false, ctx?: StreamCtx): Promise<Json> => {
  const key = `s:${apiId}:${url ?? ""}:${ctx?.batchId ?? ""}:${ctx?.subjectId ?? ""}`;
  if (fresh) jobs.delete(key);
  const q = [
    url ? `url=${encodeURIComponent(url)}` : "",
    ctx?.batchId ? `batchId=${encodeURIComponent(ctx.batchId)}` : "",
    ctx?.subjectId ? `subjectId=${encodeURIComponent(ctx.subjectId)}` : "",
    ctx?.childId ? `childId=${encodeURIComponent(ctx.childId)}` : "",
    fresh ? "fresh=1" : "",
  ].filter(Boolean).join("&");
  return once(key, () =>
    fetch(`/api/streams/${encodeURIComponent(apiId)}${q ? `?${q}` : ""}`)
      .then((r) => r.json())
      .then((j) => { if (!j?.playable) jobs.delete(key); return j; }) // never keep a failure around
  );
};

let hlsWarm = false;
/** Download the HLS engine ahead of time so the player never waits for it. */
export function warmPlayerEngine() {
  if (hlsWarm || typeof window === "undefined") return;
  hlsWarm = true;
  void import("hls.js").catch(() => { hlsWarm = false; });
}

/** Start loading a lecture (details, then its stream) before the player screen has even mounted. */
export function prefetchLecture(batchId: string, subjectSlug: string, contentId: string) {
  warmPlayerEngine();
  fetchDetail(batchId, subjectSlug, contentId)
    .then((d) => {
      const lec = d?.lecture;
      if (!d?.success || !lec) return;
      const type = String(lec.urlType ?? "youtube").toLowerCase();
      if (type === "youtube") return;
      const apiId = lec.videoApiId || lec.videoId || (lec.videoUrl ? contentId : "");
      if (apiId) void fetchStream(apiId, lec.videoUrl || undefined, false, { batchId, subjectId: subjectSlug, childId: contentId }).catch(() => {});
    })
    .catch(() => {});
}
