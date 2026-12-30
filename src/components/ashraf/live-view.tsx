"use client";

import { useEffect, useMemo, useState } from "react";
import { Radio } from "lucide-react";
import { useEnrolledIds } from "@/lib/classes";
import type { CatalogBatch } from "./batch-card";
import { LiveSections, type LiveData } from "./live-card";
import { EmptyBox, Skel, LivePill } from "./ui";

const EMPTY: LiveData = { live: [], upcoming: [], endedToday: [], endedYesterday: [] };

/** Live & schedule across every enrolled batch (batch picker on top). */
export function LiveView() {
  const ids = useEnrolledIds();
  const [catalog, setCatalog] = useState<CatalogBatch[] | null>(null);
  const [active, setActive] = useState<string>("");
  const [data, setData] = useState<LiveData | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/batches")
      .then((r) => r.json())
      .then((d: { batches?: CatalogBatch[] }) => alive && setCatalog(d.batches ?? []))
      .catch(() => alive && setCatalog([]));
    return () => { alive = false; };
  }, []);

  const mine = useMemo(() => (catalog ?? []).filter((b) => ids.includes(b._id)), [catalog, ids]);
  const current = mine.find((b) => b._id === active) ?? mine[0];

  useEffect(() => {
    if (!current) return;
    let alive = true;
    setData(null);
    fetch(`/api/batches/${current._id}/live`)
      .then((r) => r.json())
      .then((d) => alive && setData(d?.success ? d : EMPTY))
      .catch(() => alive && setData(EMPTY));
    return () => { alive = false; };
  }, [current?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-10">
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-5 px-4 pt-4 sm:px-6">
        <div className="ac-hero-grad relative overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-[#5A4BDA]/25">
          <span className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-[#FFD60A]/25 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25"><Radio className="h-7 w-7" /></span>
            <div className="min-w-0 flex-1">
              <h1 className="text-[24px] font-extrabold leading-tight">Live &amp; Schedule</h1>
              <p className="text-[12.5px] font-medium text-white/80">Live now · Scheduled · Ended today &amp; yesterday</p>
            </div>
          </div>
          {data && (
            <div className="relative mt-4 grid grid-cols-4 gap-2 text-center">
              {[
                { n: data.live.length, l: "Live", hot: data.live.length > 0 },
                { n: data.upcoming.length, l: "Upcoming" },
                { n: data.endedToday.length, l: "Today" },
                { n: data.endedYesterday.length, l: "Yesterday" },
              ].map((x) => (
                <div key={x.l} className={`rounded-2xl px-1 py-2 ring-1 ring-white/15 ${x.hot ? "bg-red-500" : "bg-white/12"}`}>
                  <p className="text-[19px] font-extrabold leading-none">{x.n}</p>
                  <p className="mt-1 text-[10.5px] font-semibold text-white/80">{x.l}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        {catalog === null ? (
          <Skel className="h-40" />
        ) : mine.length === 0 ? (
          <EmptyBox icon={<LivePill className="h-6" />} title="Live section enrolled batch ke liye hai" hint="Pehle kisi batch me Enroll karo, phir uski live aur schedule classes yahan dikhengi." />
        ) : (
          <>
            <div className="ac-no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {mine.map((b) => {
                const on = b._id === current?._id;
                return (
                  <button key={b._id} onClick={() => setActive(b._id)} className={`shrink-0 cursor-pointer rounded-full px-4 py-2 text-[13px] font-bold ${on ? "" : "ac-card ac-ink"}`} style={on ? { background: "var(--ac-ink)", color: "var(--ac-page)" } : undefined}>
                    <span className="line-clamp-1 max-w-[220px]">{b.name}</span>
                  </button>
                );
              })}
            </div>
            {data === null || !current ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} className="h-28" />)}</div>
            ) : (
              <LiveSections data={data} batch={{ id: current._id, name: current.name, image: current.previewImage }} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
