// ============================================================================
// PW CloudFront signed-folder registry + upstream fetch lanes (server-side).
//
// Lectures are served through the SAME pipeline as the owner's production
// site: a per-video folder signature from the upstream video-url API whose
// Policy covers the WHOLE folder (…/<folder>/*) — manifests, init segments,
// media segments and AES keys all resolve with the same query string.
//
// Our origin reaches the signed CloudFront assets through ordered LANES
// (see fetchSignedAsset below):
//
//   delta  — https://apiserver.deltastudy.fun/api/pi/play?url=<encoded URL>
//            Heroku pass-through: the server fetches ANY valid signed
//            CloudFront URL and returns the bytes. It signs nothing itself
//            and its CORS is locked to deltastudy.fun, so it is usable
//            ONLY server-side — exactly what this module is for.
//   pearl  — https://proxy.studyparcham.in/{cf_host}/{path}{signature}
//            the owner's proxy gateway.
//   direct — straight to CloudFront from this origin.
//
// When /api/data resolves a video we register {folder -> signed query, host}
// here; the /api/pw/[...path] relay serves every asset through our own
// origin without leaking the signed query to the browser.
// ============================================================================

const registry = new Map<string, { query: string; host: string; registeredAt: number }>();
const MAX_ENTRIES = 500;
const ENTRY_TTL_MS = 6 * 60 * 60 * 1000; // signatures live for months; refresh resolves anyway

/** The default PW media host (most lecture folders live here). */
export const CLOUDFRONT_HOST = 'd1d34p8vz63oiq.cloudfront.net';

/**
 * Proxy gateway template — the owner-provided API for lecture assets:
 *   https://proxy.studyparcham.in/{cf_host}/{folder}/hls/720/main.m3u8{signature}
 * Override with PW_PROXY_ORIGIN env when self-hosting the gateway.
 */
export function pwProxyOrigin(): string {
  return (process.env.PW_PROXY_ORIGIN || 'https://proxy.studyparcham.in').replace(/\/+$/, '');
}

// ---------------------------------------------------------------------------
// Upstream lanes
// ---------------------------------------------------------------------------

export type UpstreamMode = 'delta' | 'pearl' | 'direct';

/** First lane to try — env `PW_UPSTREAM_MODE`, default `pearl`. */
export function upstreamMode(): UpstreamMode {
  const v = (process.env.PW_UPSTREAM_MODE || 'pearl').toLowerCase().trim();
  return v === 'pearl' || v === 'direct' ? (v as UpstreamMode) : 'delta';
}

/** Delta pass-through endpoint — env `PW_DELTA_PLAY_API` to override. */
export function deltaPlayUrl(): string {
  return (process.env.PW_DELTA_PLAY_API || 'https://apiserver.deltastudy.fun/api/pi/play').trim();
}

/**
 * Full lane order: configured mode first, then the remaining ones by measured
 * speed (pearl ≈0.2s/seg → direct ≈0.3-0.5s/seg → delta ≈1.7s/seg; delta also
 * burned a wasted 403 round-trip per segment when the query was escaped).
 */
function laneChain(): UpstreamMode[] {
  const first = upstreamMode();
  const rest: UpstreamMode[] = (['pearl', 'direct', 'delta'] as UpstreamMode[]).filter((m) => m !== first);
  return [first, ...rest];
}

/** Concrete upstream URL for a lane. `path` = "<folder>/<asset…>" (pre-encoded). */
function laneAssetUrl(lane: UpstreamMode, host: string, path: string, signedQuery: string): string {
  const target = `https://${host}/${path}${signedQuery}`;
  if (lane === 'direct') return target;
  if (lane === 'pearl') return `${pwProxyOrigin()}/${host}/${path}${signedQuery}`;
  return `${deltaPlayUrl()}?url=${encodeURIComponent(target)}`;
}

export interface FetchSignedOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
}

/**
 * Fetch a signed CloudFront asset trying each upstream lane in order.
 * A lane wins when the fetch resolves with a non-403, non-5xx status; on
 * network errors / 403 / 5xx the next lane is tried. Returns the first
 * winning response, or the last response when every lane failed (a
 * synthesized 502 if all lanes threw).
 *
 * `pathAfterHost` must be the percent-encoded path below the distribution
 * root, e.g. "<folder>/dash/720/init.mp4". `signedQuery` starts with "?".
 */
export async function fetchSignedAsset(
  host: string,
  pathAfterHost: string,
  signedQuery: string,
  opts: FetchSignedOptions = {},
): Promise<Response> {
  let query = signedQuery.startsWith('?') ? signedQuery : signedQuery ? `?${signedQuery}` : '';
  // CloudFront validates the Signature value byte-for-byte — the signer's
  // alphabet uses literal `~`, so any %7E escaping picked up along the
  // URL/path chain MUST be unescaped or the direct lane 403s (pearl decodes
  // server-side and tolerates both, but we normalize once for all lanes).
  if (query.includes('%7E')) query = query.replace(/%7E/g, '~');
  const lanes = laneChain();
  let last: Response | null = null;
  let lastErr: unknown = null;
  for (const lane of lanes) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 60000);
    try {
      const res = await fetch(laneAssetUrl(lane, host, pathAfterHost, query), {
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36',
          ...(opts.headers || {}),
        },
      });
      clearTimeout(timer);
      if (res.status !== 403 && res.status < 500) return res; // lane win
      last = res; // genuine upstream failure — remember, try next lane
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
    }
  }
  if (last) return last;
  return new Response(
    JSON.stringify({ success: false, error: lastErr instanceof Error ? lastErr.message : 'All upstream lanes failed' }),
    { status: 502, headers: { 'Content-Type': 'application/json' } },
  );
}

export function registerSignedFolder(folder: string, signedQuery: string, host = ''): void {
  const f = folder.trim();
  if (!f) return;
  if (registry.size >= MAX_ENTRIES) {
    const oldest = registry.keys().next().value;
    if (oldest) registry.delete(oldest);
  }
  registry.set(f, {
    query: signedQuery.startsWith('?') ? signedQuery : signedQuery ? `?${signedQuery}` : '',
    host: host || registry.get(f)?.host || '',
    registeredAt: Date.now(),
  });
}

export function registerFolderHost(folder: string, host: string): void {
  const f = folder.trim();
  if (!f || !host) return;
  const hit = registry.get(f);
  if (hit) hit.host = host;
  else registerSignedFolder(f, '', host);
}

export function getSignedQuery(folder: string): string | null {
  const hit = registry.get(folder.trim());
  if (!hit) return null;
  if (Date.now() - hit.registeredAt > ENTRY_TTL_MS) {
    registry.delete(folder.trim());
    return null;
  }
  return hit.query || null;
}

export function getHostForFolder(folder: string): string {
  return registry.get(folder.trim())?.host || CLOUDFRONT_HOST;
}

/** Extract the video folder uuid from an upstream manifest URL. */
export function folderFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    return parts[0] && /^[a-f0-9-]{16,}$/i.test(parts[0]) ? parts[0] : (parts[0] ?? '');
  } catch {
    return '';
  }
}

/** Extract the host from an upstream URL (cloudfront distributions only). */
export function hostFromUrl(url: string): string {
  try {
    const u = new URL(url);
    return /\.cloudfront\.net$/i.test(u.host) ? u.host : '';
  } catch {
    return '';
  }
}

/** Everything after the folder segment: "hls/720/main.m3u8" etc. */
export function subPathFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    return parts.slice(1).map((p) => encodeURIComponent(decodeURIComponent(p))).join('/');
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Signature helpers
// ---------------------------------------------------------------------------

/** Expiry (epoch seconds) of a folder-wide CloudFront policy, or null. */
export function policyExpiry(signedQuery: string): number | null {
  const m = signedQuery.match(/Policy=([^&]+)/);
  if (!m) return null;
  try {
    const decoded = Buffer.from(m[1], 'base64').toString('utf8');
    const json = JSON.parse(decoded.slice(decoded.indexOf('{'), decoded.lastIndexOf('}') + 1)) as {
      Statement?: Array<{ Condition?: { DateLessThan?: { 'AWS:EpochTime'?: number } } }>;
    };
    const exp = json.Statement?.[0]?.Condition?.DateLessThan?.['AWS:EpochTime'];
    return typeof exp === 'number' ? exp : null;
  } catch {
    return null;
  }
}

/** Returns the query when it is not expired, else null. */
export function nonExpiredQuery(q: string | null | undefined): string | null {
  if (!q) return null;
  const exp = policyExpiry(q);
  if (exp && Math.floor(Date.now() / 1000) >= exp) return null;
  return q;
}

/** Pull the "?Signature=…" part out of any signed URL. */
export function signedQueryOf(url: string): string {
  const i = url.indexOf('?');
  return i >= 0 && url.includes('Signature=') ? url.slice(i) : '';
}
