"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X, BookOpen } from "lucide-react";
import { useApp } from "@/lib/store";
import { BRAND_LOGO } from "@/lib/branding";
import { memGet, memSet } from "@/lib/prefetch";
import { BackHeader, EmptyBox, FolderRow, ICONS, MetaChip, Skel, cleanName, folderIcon, isWideIcon, subjectCover } from "./ui";

interface Topic { id: string; name: string; videos: number; notes: number; exercises: number }

function prettify(slug: string): string {
  return slug.split("-").slice(0, -1).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

export function SubjectView({ batchId, subjectSlug }: { batchId: string; subjectSlug: string }) {
  const { navigate, goUp } = useApp();
  const subjectName = useApp((s) => s.subjectName) || prettify(subjectSlug);
  const [topics, setTopics] = useState<Topic[] | null>(() => memGet<Topic[]>(`topics:${batchId}:${subjectSlug}`) ?? null);
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/batches/${batchId}/subjects/${encodeURIComponent(subjectSlug)}/topics`)
      .then((r) => r.json())
      .then((d) => { const t = d?.topics ?? []; memSet(`topics:${batchId}:${subjectSlug}`, t); if (alive) setTopics(t); })
      .catch(() => { if (alive) setTopics((cur) => cur ?? []); });
    return () => { alive = false; };
  }, [batchId, subjectSlug]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (topics ?? []).filter((t) => !s || t.name.toLowerCase().includes(s));
  }, [topics, q]);

  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-10">
      <BackHeader
        title={cleanName(subjectName)}
        logo={BRAND_LOGO}
        onBack={goUp}
        right={
          <button onClick={() => { setSearchOpen((o) => !o); if (searchOpen) setQ(""); }} aria-label="Search" className="ac-ink mr-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full">
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>
        }
      />
      <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-3 px-4 pt-3 sm:px-6 lg:max-w-6xl lg:grid-cols-2 lg:gap-4 lg:pt-6">
        {/* subject banner */}
        <div className="ac-hero-grad relative overflow-hidden rounded-3xl p-4 text-white shadow-lg shadow-[#5A4BDA]/25 lg:col-span-2">
          <span className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#FFD60A]/25 blur-3xl" />
          <div className="relative flex items-center gap-4">
            <span className="flex h-[88px] w-[88px] shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-md ring-2 ring-white/40" style={{ width: isWideIcon(folderIcon(subjectName)) ? 132 : 88 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={subjectCover(subjectName) ?? folderIcon(subjectName)} alt="" draggable={false} className={`select-none ${subjectCover(subjectName) ? "h-full w-full object-cover" : "max-h-[82%] max-w-[88%] object-contain"}`} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-widest text-white/70">Subject</p>
              <h1 className="line-clamp-2 text-[21px] font-extrabold leading-tight">{cleanName(subjectName)}</h1>
              <p className="mt-1 text-[12.5px] font-semibold text-white/80">{topics === null ? "Loading chapters…" : `${topics.length} chapters`}</p>
            </div>
          </div>
        </div>
        {searchOpen && (
          <label className="ac-card flex h-11 items-center gap-2 px-4 lg:col-span-2">
            <Search className="ac-muted h-4 w-4" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chapter search…" className="ac-ink w-full bg-transparent text-sm outline-none" />
          </label>
        )}
        {topics === null ? (
          Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="h-[76px]" />)
        ) : shown.length === 0 ? (
          <div className="lg:col-span-2"><EmptyBox icon={<BookOpen className="h-7 w-7" />} title="Koi chapter nahi mila" /></div>
        ) : (
          shown.map((t, i) => (
            <FolderRow
              key={t.id}
              index={i + 1}
              name={cleanName(t.name)}
              meta={
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  <MetaChip icon={ICONS.teacher} label={`${t.videos} lectures`} />
                  <MetaChip icon={ICONS.folderDownload} label={`${t.notes} notes`} />
                  <MetaChip icon={ICONS.notes} label={`${t.exercises} DPP`} />
                </span>
              }
              onOpen={() => navigate({ view: "topic", batchId, subjectSlug, topicId: t.id, topicName: t.name })}
            />
          ))
        )}
      </main>
    </div>
  );
}
