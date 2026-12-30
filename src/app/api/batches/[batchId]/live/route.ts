import { NextRequest, NextResponse } from "next/server";
import { apiGet, TTL } from "@/lib/study-api";

export const dynamic = "force-dynamic";

/**
 * GET /api/batches/:batchId/live
 * Live section data for an enrolled batch: live now, upcoming (scheduled),
 * and classes that ended today / yesterday. Status is computed from the
 * class start/end times so it never depends on an upstream flag.
 */

type Raw = {
  type?: string;
  _id?: string;
  data?: {
    _id?: string;
    topic?: string;
    date?: string;
    startTime?: string;
    endTime?: string;
    urlType?: string;
    url?: string;
    batchSubjectId?: string;
    isLive?: boolean;
    tag?: string | { name?: string };
    tags?: { name?: string }[];
    videoDetails?: { name?: string; image?: string; duration?: string; videoUrl?: string };
    teachers?: { firstName?: string; lastName?: string }[];
  };
};
type Resp = { data?: Raw[] | { data?: Raw[] } | null } | Raw[];

export type LiveClass = {
  id: string;
  title: string;
  subject: string;
  batchSubjectId: string;
  startTime: string;
  endTime: string;
  thumbnail: string;
  duration: string;
  teacher: string;
  url: string;
  urlType: string;
  status: "live" | "upcoming" | "ended";
  day: "today" | "yesterday" | "other";
};

function tagName(tag: unknown): string {
  if (!tag) return "";
  if (typeof tag === "string") return tag;
  return (tag as { name?: string }).name ?? "";
}

function dayKey(d: Date): string {
  // IST day key (PW schedules run on Indian time)
  const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
  return ist.toISOString().slice(0, 10);
}

function toArray(payload: unknown): Raw[] {
  const p = payload as { data?: unknown } | Raw[] | null | undefined;
  if (Array.isArray(p)) return p;
  if (p && Array.isArray(p.data)) return p.data as Raw[];
  const inner = (p as { data?: { data?: unknown } } | null | undefined)?.data;
  if (inner && Array.isArray(inner.data)) return inner.data as Raw[];
  return [];
}

async function fetchDay(batchId: string, dateKey: string | null): Promise<Raw[]> {
  const q = dateKey ? `date=${dateKey}` : "";
  const variants = [
    `/v2/batches/${batchId}/todays-schedule${q ? `?${q}` : ""}`,
    `/batch-service/v1/batch-subject-schedules/today?batchId=${batchId}${q ? `&${q}` : ""}`,
    `/batch-service/v1/batch-schedules/today?batchId=${batchId}${q ? `&${q}` : ""}`,
  ];
  for (const path of variants) {
    const res = await apiGet<Resp>(path, { ttl: TTL.misc, timeoutMs: 20000 });
    const arr = toArray(res.data);
    if (arr.length > 0) return arr;
  }
  return [];
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ batchId: string }> }
) {
  const { batchId } = await params;
  const now = new Date();
  const todayKey = dayKey(now);
  const yesterdayKey = dayKey(new Date(now.getTime() - 24 * 3600 * 1000));

  const [today, yesterday] = await Promise.all([
    fetchDay(batchId, null),
    fetchDay(batchId, yesterdayKey),
  ]);

  const seen = new Set<string>();
  const out: LiveClass[] = [];
  for (const row of [...today, ...yesterday]) {
    const c = row.data ?? {};
    const id = c._id ?? row._id ?? "";
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const start = c.startTime ?? c.date ?? "";
    const end = c.endTime ?? "";
    const s = start ? new Date(start) : null;
    const e = end ? new Date(end) : null;
    let status: LiveClass["status"] = "upcoming";
    if (s && e) {
      if (now >= s && now <= e) status = "live";
      else if (now > e) status = "ended";
    } else if (s) {
      status = now >= s ? (now.getTime() - s.getTime() < 3 * 3600 * 1000 ? "live" : "ended") : "upcoming";
    }
    if (c.isLive === true && status === "ended" && e && now.getTime() - e.getTime() < 15 * 60 * 1000) status = "live";
    const k = s ? dayKey(s) : todayKey;
    const day: LiveClass["day"] = k === todayKey ? "today" : k === yesterdayKey ? "yesterday" : "other";
    out.push({
      id,
      title: c.videoDetails?.name ?? c.topic ?? "Class",
      subject: tagName(c.tag) || c.tags?.[0]?.name || "",
      batchSubjectId: c.batchSubjectId ?? "",
      startTime: start,
      endTime: end,
      thumbnail: c.videoDetails?.image ?? "",
      duration: c.videoDetails?.duration ?? "",
      teacher: (c.teachers ?? []).map((t) => [t.firstName, t.lastName].filter(Boolean).join(" ")).filter(Boolean).join(", "),
      url: c.url ?? c.videoDetails?.videoUrl ?? "",
      urlType: (c.urlType ?? "").toLowerCase(),
      status,
      day,
    });
  }
  out.sort((a, b) => new Date(a.startTime || 0).getTime() - new Date(b.startTime || 0).getTime());

  return NextResponse.json({
    success: true,
    live: out.filter((c) => c.status === "live"),
    upcoming: out.filter((c) => c.status === "upcoming"),
    endedToday: out.filter((c) => c.status === "ended" && c.day === "today").reverse(),
    endedYesterday: out.filter((c) => c.status === "ended" && c.day === "yesterday").reverse(),
  });
}
