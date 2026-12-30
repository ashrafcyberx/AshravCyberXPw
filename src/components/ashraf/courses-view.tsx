"use client";

import { useMemo, useState } from "react";
import { Search, X, ChevronDown, ArrowDownUp } from "lucide-react";
import { useApp } from "@/lib/store";
import { enrollLocally } from "@/lib/local-enrollments";
import { CLASS_OPTIONS, matchesClass, useEnrolledIds } from "@/lib/classes";
import { newestFirst, useCatalog } from "@/lib/catalog";
import { PLATFORM_NAME } from "@/lib/branding";
import { BatchCard, type CatalogBatch } from "./batch-card";
import { EmptyBox, Skel, Toast } from "./ui";

const PAGE = 18;
type Sort = "new" | "name";

/** All Courses: every batch, with search, class chips and sorting. */
export function CoursesView() {
  const { navigate } = useApp();
  const { batches, loading, error } = useCatalog();
  const enrolledIds = useEnrolledIds();
  const enrolled = useMemo(() => new Set(enrolledIds), [enrolledIds]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState<Sort>("new");
  const [visible, setVisible] = useState(PAGE);
  const [toast, setToast] = useState("");

  const list = useMemo(() => {
    const opt = CLASS_OPTIONS.find((c) => c.id === filter);
    const s = q.trim().toLowerCase();
    let out = batches;
    if (opt) out = out.filter((b) => matchesClass(b.name, opt));
    if (s) out = out.filter((b) => `${b.name} ${b.byName} ${b.language ?? ""}`.toLowerCase().includes(s));
    return sort === "new" ? newestFirst(out) : [...out].sort((a, b) => a.name.localeCompare(b.name));
  }, [batches, q, filter, sort]);

  const open = (b: CatalogBatch) => navigate({ view: "batch", batchId: b._id, batchName: b.name, batchImage: b.previewImage });
  const enroll = (b: CatalogBatch) => {
    enrollLocally(b._id);
    setToast("Enrolled! My Course khul gaya");
    setTimeout(() => setToast(""), 2400);
    navigate({ view: "enrolled" });
  };

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 pb-28 pt-4 sm:px-6 md:pb-12 lg:px-8">
      <div>
        <h1 className="ac-ink text-[26px] font-extrabold leading-tight">All Courses</h1>
        <p className="ac-muted text-[13px] font-semibold">{loading ? "Loading…" : `${list.length.toLocaleString()} ${PLATFORM_NAME} batches`}</p>
      </div>

      <div className="flex gap-2.5">
        <label className="ac-card flex h-12 min-w-0 flex-1 items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#5A4BDA]/40">
          <Search className="ac-muted h-[18px] w-[18px] shrink-0" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setVisible(PAGE); }} placeholder="Search all batches…" className="ac-ink w-full bg-transparent text-sm outline-none placeholder:opacity-60" aria-label="Search all batches" />
          {q && <button onClick={() => setQ("")} aria-label="Clear" className="ac-muted cursor-pointer"><X className="h-4 w-4" /></button>}
        </label>
        <button onClick={() => setSort((s) => (s === "new" ? "name" : "new"))} className="ac-card ac-ink flex h-12 shrink-0 cursor-pointer items-center gap-2 px-4 text-[13px] font-bold">
          <ArrowDownUp className="h-4 w-4 text-[#5A4BDA]" /> {sort === "new" ? "Newest" : "A – Z"}
        </button>
      </div>

      <div className="ac-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {[{ id: "all", label: "All" }, ...CLASS_OPTIONS.map((o) => ({ id: o.id, label: o.label }))].map((o) => {
          const on = filter === o.id;
          return (
            <button key={o.id} onClick={() => { setFilter(o.id); setVisible(PAGE); }} className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-[13px] font-bold transition ${on ? "border-[#5A4BDA] bg-[#5A4BDA] text-white shadow-md shadow-[#5A4BDA]/30" : "ac-card ac-ink"}`}>
              {o.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 6 }).map((_, i) => <Skel key={i} className="h-72" />)}</div>
      ) : error ? (
        <EmptyBox title="Batches unavailable" hint={error} />
      ) : list.length === 0 ? (
        <EmptyBox title="Koi batch nahi mila" hint="Search ya filter badal ke dekho." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.slice(0, visible).map((b) => <BatchCard key={b._id} batch={b} enrolled={enrolled.has(b._id)} onOpen={() => open(b)} onEnroll={() => enroll(b)} />)}
          </div>
          {visible < list.length && (
            <div className="flex justify-center pt-2">
              <button onClick={() => setVisible((v) => v + PAGE)} className="ac-btn flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold shadow-md shadow-[#5A4BDA]/25">Load more <ChevronDown className="h-4 w-4" /></button>
            </div>
          )}
        </>
      )}
      <Toast msg={toast} />
    </div>
  );
}
