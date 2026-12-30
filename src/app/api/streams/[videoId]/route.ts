import { NextRequest, NextResponse } from "next/server";
import {
  apiGet,
  TTL,
  cacheGet,
  cacheSet,
  parseVideoFolder,
  isSignedUrl,
  probeHlsFolder,
  deltaPlayFetch,
  signerFetch,
  type ProbeStep,
  guestTokenState,
  lxpwGet,
} from "@/lib/study-api";
import { lxVideoUrl, ownerSignedQuery, lxLastStatus } from "@/lib/lx-video";
import { nsResolveM3u8, nsRelayPlaylistUrl } from "@/lib/nextstudy";
import {
  registerSignedFolder,
  nonExpiredQuery,
  signedQueryOf,
  hostFromUrl,
  folderFromUrl,
  fetchSignedAsset,
  CLOUDFRONT_HOST,
} from "@/lib/pw-cdn";

/** PW URLs carry the subject SLUG; learnxpw / the owner signer want the MASTER subject id. */
async function masterSubjectId(batchId: string, slug: string): Promise<string> {
  if (/^[a-f0-9]{24}$/i.test(slug)) return slug;
  const key = `msub:${batchId}`;
  type Sub = { subjectId?: string; _id?: string; slug?: string; subject?: string };
  let subs = cacheGet<Sub[]>(key);
  if (!subs) {
    const r = await apiGet<{ data?: { subjects?: Sub[] } }>(`/v3/batches/${encodeURIComponent(batchId)}/details`, { ttl: TTL.details, timeoutMs: 12000 });
    subs = r.data?.data?.subjects ?? null;
    if (!subs?.length) {
      const m = await lxpwGet<{ data?: { subjects?: Sub[] } }>(`/BatchInfo?BatchId=${encodeURIComponent(batchId)}&Type=details`, 12000);
      subs = m?.data?.subjects ?? null;
    }
    if (subs?.length) cacheSet(key, subs, TTL.details);
  }
  const hit = subs?.find((x) => x.slug === slug || x._id === slug || x.subjectId === slug);
  return hit?.subjectId || hit?._id || "";
}

export const dynamic = "force-dynamic";
export const maxDuration = 30;

type VideoInfoResponse = {
  data?: {
    _id?: string;
    name?: string;
    image?: string;
    videoUrl?: string;
    hls_url?: string;
    duration?: string;
    status?: string;
    types?: string[];
    drmProtected?: boolean;
  };
};

export type StreamResolution = {
  playable: boolean;
  kind: "mp4" | "hls" | "dash" | "unknown";
  url: string;
  reason?: string;
  /** extra playback hints consumed by the premium player */
  folder?: string;
  engine?: "hls" | "dash" | "native";
  manifestVia?: string;
  clearKey?: string;
  clearKid?: string;
  sig?: string;
  title?: string;
  duration?: string;
  /** relative url that shows exactly which upstream step failed (for support) */
  diagUrl?: string;
  /** short human-readable failure code, e.g. "studyspark:403 · vidcloud:TimeoutError · token:fallback" */
  diag?: string;
  steps?: ProbeStep[];
};

const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const streamCacheKey = (id: string) => `stream:${id}`;

function classify(url: string): StreamResolution["kind"] {
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".m3u8")) return "hls";
  if (clean.endsWith(".mpd")) return "dash";
  if (/\.(mp4|webm|mov|m4v)$/.test(clean)) return "mp4";
  return "unknown";
}

/** Pull the ClearKey KID out of a DASH manifest (PW uses ClearKey PSSH boxes). */
function extractKid(mpd: string): string | undefined {
  const m = mpd.match(/cenc:default_KID="([a-f0-9-]{36})"/i);
  return m ? m[1] : undefined;
}

/**
 * GET /api/streams/:videoId[?url=<rawVideoUrl>]
 * Resolve a penpencilvdo lecture into a playable plan:
 *   1. Universal HLS chain — signed variant playlists/segments/keys through the
 *      public signer relay, rewritten to /api/hls/... (works for all lectures).
 *   2. Delta Gate DASH — for URLs that already carry a CloudFront signature,
 *      the manifest is proxied through apiserver.deltastudy.fun/api/pi/play.
 * The caller may pass the lecture's raw stream URL (?url=...) to skip the
 * upstream /v1/videos lookup (useful when the primary host is degraded).
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ videoId: string }> }
) {
  const { videoId } = await params;
  if (!videoId) {
    return NextResponse.json({ success: false, error: "videoId required" }, { status: 400 });
  }

  const passedUrl = (req.nextUrl.searchParams.get("url") ?? "").trim();
  const batchId = (req.nextUrl.searchParams.get("batchId") ?? "").trim();
  const subjectId = (req.nextUrl.searchParams.get("subjectId") ?? "").trim();
  const childId = (req.nextUrl.searchParams.get("childId") ?? "").trim() || videoId;
  const cacheKey = streamCacheKey(`${videoId}:${passedUrl ? "u" : ""}:${batchId}:${subjectId}`);

  const fresh = req.nextUrl.searchParams.get("fresh") === "1";
  const debug = req.nextUrl.searchParams.get("debug") === "1";
  const steps: ProbeStep[] = [];
  const diagUrl = `/api/streams/${encodeURIComponent(videoId)}?debug=1&fresh=1${passedUrl ? `&url=${encodeURIComponent(passedUrl)}` : ""}`;

  const cached = fresh || debug ? null : cacheGet<StreamResolution>(cacheKey);
  if (cached) {
    return NextResponse.json({ success: true, ...cached });
  }

  let rawUrl = passedUrl;
  let name = "";
  let duration = "";
  let drmProtected = false;

  if (!rawUrl) {
    const res = await apiGet<VideoInfoResponse>(`/v1/videos/${encodeURIComponent(videoId)}`, {
      ttl: TTL.schedule,
      timeoutMs: 15000,
    });

    const vd = res.data?.data;
    rawUrl = vd?.videoUrl ?? vd?.hls_url ?? "";
    name = vd?.name ?? "";
    duration = vd?.duration ?? "";
    drmProtected = !!vd?.drmProtected;
  }

  const finish = (out: StreamResolution, ttlMs = TTL.misc) => {
    // failures are only remembered for a few seconds so Retry really retries
    if (!out.playable) {
      const byHost = new Map<string, string>();
      for (const st of steps) {
        const label = st.host.replace(/^(api|proxy)\./, "").split(".")[0];
        if (!byHost.has(label) || st.ok) byHost.set(label, String(st.status));
      }
      const parts = byHost.size ? [...byHost].map(([h, v]) => `${h}:${v}`) : [parseVideoFolder(out.url || "") ? "no-probe" : "no-folder-id"];
      out = { ...out, diagUrl, diag: out.diag ?? `${parts.join(" · ")} · token:${guestTokenState()}` };
      ttlMs = 8 * 1000;
    }
    if (debug) out = { ...out, steps };
    if (!debug) cacheSet(cacheKey, out, ttlMs);
    return NextResponse.json({ success: true, ...out });
  };

  // The id itself can be the video folder (common when the lecture row has no url field).
  if (!rawUrl && UUID.test(videoId)) {
    const q = await probeHlsFolder(videoId, steps);
    if (q) {
      return finish(
        { playable: true, kind: "hls", url: `/api/hls/${videoId}/master.m3u8`, folder: videoId, engine: "hls", manifestVia: "signer-relay", title: name, duration },
        5 * 60 * 1000
      );
    }
  }

  if (!rawUrl && !(batchId && subjectId)) {
    return finish({
      playable: false,
      kind: "unknown",
      url: "",
      reason: "Is class ka video link server par abhi publish nahi hua. Thodi der baad Retry karo.",
    });
  }

  const DRM_MSG =
    "Ye class DRM-protected hai (PW ki official app me hi chalti hai), isliye is app me nahi chal sakti. Doosri class ya Backup player try karo.";
  // DRM is only reported AFTER the signed-lane / signer chains had their chance:
  // PW often flags recorded lectures as DRM although the AES-HLS rendition plays fine.
  const drmBlocked = drmProtected || (/\/drm\//i.test(rawUrl.split("?")[0]) && !isSignedUrl(rawUrl));

  // ------------------------------------------------------------------
  // 0) Aura-style signed folder relay (works when the public signer relays 403)
  //    Signature sources: url already signed -> learnxpw video-url API.
  //    The folder-wide CloudFront query is carried statelessly in the path and the
  //    bytes are fetched through the pearl / direct / delta lanes (see lib/pw-cdn.ts).
  // ------------------------------------------------------------------
  const cfFolder = folderFromUrl(rawUrl) || parseVideoFolder(rawUrl) || "";
  let cfHost = hostFromUrl(rawUrl) || CLOUDFRONT_HOST;
  let signedQuery = nonExpiredQuery(signedQueryOf(rawUrl));
  let lxUsed = false;
  let folderOverride = "";
  if (!signedQuery && batchId && subjectId) {
    const master = await masterSubjectId(batchId, subjectId).catch(() => "");
    steps.push({ host: "subject-master", q: subjectId, ok: !!master, status: master ? 200 : "none" });
    const subs = [...new Set([master, subjectId].filter(Boolean))];
    const vids = [...new Set([childId, videoId].filter(Boolean))];
    outer: for (const sj of subs) {
      for (const vd of vids) {
        const vu = await lxVideoUrl(batchId, sj, vd).catch(() => null);
        steps.push({ host: "learnxpw.site", q: "video-url", ok: !!vu?.signedUrl, status: vu ? (vu.signedUrl ? 200 : "no-signature") : lxLastStatus() });
        if (vu?.signedUrl) {
          signedQuery = nonExpiredQuery(vu.signedUrl.startsWith("?") ? vu.signedUrl : `?${vu.signedUrl}`);
          cfHost = hostFromUrl(vu.url) || cfHost;
          if (!cfFolder && vu.url) folderOverride = folderFromUrl(vu.url);
          lxUsed = !!signedQuery;
          if (signedQuery) break outer;
        } else if (vu?.url && !rawUrl) {
          folderOverride = folderFromUrl(vu.url);
          cfHost = hostFromUrl(vu.url) || cfHost;
        }
      }
    }
    if (!signedQuery) {
      for (const sj of subs) {
        for (const vd of vids) {
          const oq = await ownerSignedQuery(batchId, vd, sj);
          steps.push({ host: "video-detail.studyparcham.in", q: "sign", ok: !!oq, status: oq ? 200 : "none" });
          signedQuery = nonExpiredQuery(oq);
          if (signedQuery) break;
        }
        if (signedQuery) break;
      }
    }
  }
  const relayFolder = cfFolder || folderOverride || (rawUrl ? "" : videoId);
  if (signedQuery && relayFolder && /^[a-f0-9-]{16,}$/i.test(relayFolder)) {
    registerSignedFolder(relayFolder, signedQuery, cfHost);
    const sig = Buffer.from(signedQuery.replace(/^\?/, ""), "utf8").toString("base64url");
    const hostSeg = cfHost === CLOUDFRONT_HOST ? "" : `/h/${cfHost}`;
    // probe the 720p media playlist through the lanes so we only claim "playable" when it really is
    const probe = await fetchSignedAsset(cfHost, `${relayFolder}/hls/720/main.m3u8`, signedQuery, { timeoutMs: 12000 }).catch(() => null);
    const txt = probe?.ok ? await probe.text().catch(() => "") : "";
    steps.push({ host: "signed-lanes", q: "720/main.m3u8", ok: txt.includes("#EXTM3U"), status: probe?.status ?? "error" });
    if (txt.includes("#EXTM3U")) {
      return finish(
        {
          playable: true,
          kind: "hls",
          url: `/api/pw${hostSeg}/${relayFolder}/s/${sig}/hls/720/main.m3u8`,
          folder: relayFolder,
          engine: "hls",
          manifestVia: lxUsed ? "signed-lanes+lx" : "signed-lanes",
          title: name,
          duration,
        },
        5 * 60 * 1000
      );
    }
  }

  // ------------------------------------------------------------------
  // 1) Universal HLS chain (no pre-existing signature required)
  // ------------------------------------------------------------------
  const folder = parseVideoFolder(rawUrl);
  if (folder) {
    const quality = await probeHlsFolder(folder, steps);
    if (quality) {
      return finish(
        {
          playable: true,
          kind: "hls",
          url: `/api/hls/${folder}/master.m3u8`,
          folder,
          engine: "hls",
          manifestVia: "signer-relay",
          title: name,
          duration,
        },
        5 * 60 * 1000
      );
    }
  }

  // ------------------------------------------------------------------
  // 2) Delta Gate DASH (requires the URL to carry its own signature)
  // ------------------------------------------------------------------
  if (isSignedUrl(rawUrl)) {
    const manifest = await deltaPlayFetch(rawUrl);
    if (manifest) {
      const kid = extractKid(manifest);
      const sigQuery = rawUrl.split("?")[1] ?? "";
      // best-effort ClearKey: PW's AES key often matches the CENC key
      let clearKey: string | undefined;
      if (folder && kid) {
        const keyRes = await signerFetch(folder, "enc.key", 12000);
        if (keyRes?.ok) {
          const buf = new Uint8Array(await keyRes.arrayBuffer());
          if (buf.length === 16) {
            clearKey = Array.from(buf)
              .map((b) => b.toString(16).padStart(2, "0"))
              .join("");
          }
        }
      }
      return finish(
        {
          playable: true,
          kind: "dash",
          url: `/api/dash/manifest?u=${encodeURIComponent(
            `https://apiserver.deltastudy.fun/api/pi/play?url=${encodeURIComponent(rawUrl)}`
          )}`,
          folder: folder ?? undefined,
          engine: "dash",
          manifestVia: "delta-gate",
          clearKid: kid,
          clearKey,
          sig: sigQuery,
          title: name,
          duration,
        },
        3 * 60 * 1000
      );
    }
  }

  // ------------------------------------------------------------------
  // 3) Plain fetchable mp4/hls (rare legacy cases)
  // ------------------------------------------------------------------
  const kind = classify(rawUrl);
  if (kind === "mp4" || (kind === "hls" && !rawUrl.includes("cloudfront"))) {
    try {
      const head = await fetch(rawUrl, { method: "HEAD", signal: AbortSignal.timeout(6000) });
      if (head.ok) {
        return finish({ playable: true, kind, url: rawUrl, engine: "native" });
      }
    } catch {
      /* fall through */
    }
  }

  if (drmBlocked) {
    return finish({ playable: false, kind: classify(rawUrl), url: rawUrl, reason: DRM_MSG, diag: "drm-protected" });
  }

  // ------------------------------------------------------------------
  // 4) NextStudy fallback (non-DRM lectures their proxy can serve)
  // ------------------------------------------------------------------
  try {
    const ns = await nsResolveM3u8({ videoId, scheduleId: childId, batchId, subjectId, title: name });
    const relay = ns?.m3u8Url ? nsRelayPlaylistUrl(ns.m3u8Url) : null;
    steps.push({ host: "nextstudy", q: "resolve-m3u8", ok: !!relay, status: ns ? 200 : "none" });
    if (relay) {
      return finish({ playable: true, kind: "hls", url: relay, engine: "hls", manifestVia: "nextstudy", title: name, duration }, 3 * 60 * 1000);
    }
  } catch {
    /* fall through */
  }

  return finish({
    playable: false,
    kind,
    url: rawUrl,
    reason: "Video server (signer) se abhi connect nahi ho paya. Retry karo, ya thodi der baad try karo.",
  });
}
