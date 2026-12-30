import { BROWSER_UA } from "@/lib/study-api";

/**
 * learnxpw.site video-url API -> { url, signedUrl }.
 * `signedUrl` is a FOLDER-WIDE CloudFront query (?Signature=…&Key-Pair-Id=…&Policy=…) that
 * signs manifests, segments and the AES key of the lecture in one go.
 */
const LX = "https://www.learnxpw.site";
const memo = new Map<string, { at: number; v: { url: string; signedUrl: string } | null }>();

let lastStatus: number | string = "none";
export const lxLastStatus = () => lastStatus;

async function lxJson<T>(path: string, timeoutMs = 12000): Promise<T | null> {
  try {
    const res = await fetch(`${LX}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "User-Agent": BROWSER_UA, Accept: "application/json, text/plain, */*", Referer: `${LX}/study/batches`, Origin: LX },
    });
    lastStatus = res.status;
    return res.ok ? ((await res.json()) as T) : null;
  } catch (e) {
    lastStatus = e instanceof Error ? e.name : "error";
    return null;
  }
}

export async function lxVideoUrl(batchId: string, subjectId: string, videoId: string) {
  const b = encodeURIComponent(batchId.trim()), s = encodeURIComponent(subjectId.trim()), v = encodeURIComponent(videoId.trim());
  const key = `${b}:${s}:${v}`;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < 10 * 60_000 && hit.v) return hit.v;

  type R = { success?: boolean; data?: { url?: string; signedUrl?: string } };
  let out: { url: string; signedUrl: string } | null = null;
  const a = await lxJson<R>(`/api/video-url?batch_id=${b}&subject_id=${s}&video_id=${v}`);
  if (a?.data?.url) out = { url: a.data.url, signedUrl: a.data.signedUrl || "" };
  if (!out) {
    const c = await lxJson<R>(`/api/get-video-url?batchId=${b}&subjectId=${s}&childId=${v}`);
    if (c?.data?.url) out = { url: c.data.url, signedUrl: c.data.signedUrl || "" };
  }
  if (memo.size > 300) memo.delete(memo.keys().next().value as string);
  if (out) memo.set(key, { at: Date.now(), v: out });
  return out;
}

/**
 * Owner signing service (same one Aura uses via LECTURE_SIGN_URL):
 *   https://video-detail.studyparcham.in/?batch_id={batch_id}&video_id={video_id}&subject_id={subject_id}
 * Returns a folder-wide signed query, or "" when unavailable. Override with env LECTURE_SIGN_URL.
 */
export async function ownerSignedQuery(batchId: string, videoId: string, subjectId: string): Promise<string> {
  const tpl = process.env.LECTURE_SIGN_URL || "https://video-detail.studyparcham.in/?batch_id={batch_id}&video_id={video_id}&subject_id={subject_id}";
  const url = tpl
    .replace(/\{batch_id\}/g, encodeURIComponent(batchId))
    .replace(/\{video_id\}/g, encodeURIComponent(videoId))
    .replace(/\{subject_id\}/g, encodeURIComponent(subjectId));
  try {
    const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(9000), headers: { "User-Agent": BROWSER_UA } });
    if (!res.ok) return "";
    const b = (await res.json()) as { url?: string; signedUrl?: string; data?: { url?: string; signedUrl?: string } };
    const signed = b.signedUrl || b.data?.signedUrl || "";
    if (signed) return signed.startsWith("?") ? signed : `?${signed}`;
    const abs = b.url || b.data?.url || "";
    return abs.includes("Signature=") ? abs.slice(abs.indexOf("?")) : "";
  } catch {
    return "";
  }
}
