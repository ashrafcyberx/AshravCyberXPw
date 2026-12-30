"use client";

import { useEffect, useState } from "react";
import { BookOpen, Radio, Megaphone, ClipboardList, FileText, CalendarDays, Users2, Check, LogOut } from "lucide-react";
import { useApp } from "@/lib/store";
import { enrollLocally, isEnrolledLocally, unenrollLocally } from "@/lib/local-enrollments";
import { useEnrolledIds } from "@/lib/classes";
import { BRAND_LOGO, TELEGRAM_URL, BRAND_NAME } from "@/lib/branding";
import { memGet, memSet } from "@/lib/prefetch";
import { fmtDate } from "./batch-card";
import { LiveSections, type LiveData } from "./live-card";
import { BackHeader, EmptyBox, FolderRow, ICONS, IconTile, LivePill, SegTabs, Skel, Thumb, Toast } from "./ui";

interface SubjectItem { id: string; name: string; slug: string; lectureCount: number }
interface BatchInfo { id: string; name: string; byName: string; description: string; startDate: string; endDate: string; language: string; previewImage: string; feeTotal: number }
type TabKey = "live" | "subjects" | "announcements" | "tests";

export function BatchDetail({ batchId }: { batchId: string }) {
  const { navigate, back } = useApp();
  const fallbackImage = useApp((s) => s.batchImage);
  const fallbackName = useApp((s) => s.batchName);
  const [payload, setPayload] = useState<{ id: string; batch: BatchInfo | null; subjects: SubjectItem[] } | null>(() => memGet(`batch:${batchId}`) ?? null);
  const ids = useEnrolledIds();
  const enrolled = ids.includes(batchId) || (typeof window !== "undefined" && ids.length === 0 && isEnrolledLocally(batchId));
  const [tab, setTabRaw] = useState<TabKey>(() => memGet<TabKey>(`batch:${batchId}:tab`) ?? "subjects");
  const setTab = (t: TabKey | ((p: TabKey) => TabKey)) => setTabRaw((p) => { const n = typeof t === "function" ? t(p) : t; memSet(`batch:${batchId}:tab`, n); return n; });
  const [toast, setToast] = useState("");

  const loading = !payload || payload.id !== batchId;
  const batch = loading ? null : payload!.batch;
  const subjects = loading ? [] : payload!.subjects;

  useEffect(() => {
    let alive = true;
    fetch(`/api/batches/${batchId}`)
      .then((r) => r.json())
      .then((d) => {
        const next = { id: batchId, batch: d?.success ? d.batch : null, subjects: d?.success ? d.subjects ?? [] : [] };
        if (d?.success) memSet(`batch:${batchId}`, next);
        if (alive) setPayload(next);
      })
      .catch(() => { if (alive) setPayload((cur) => (cur && cur.id === batchId ? cur : { id: batchId, batch: null, subjects: [] })); });
    return () => { alive = false; };
  }, [batchId]);

  // Live tab is the first thing an enrolled learner sees.
  useEffect(() => { if (enrolled && memGet(`batch:${batchId}:tab`) === undefined) setTab("live"); }, [enrolled]); // eslint-disable-line react-hooks/exhaustive-deps

  const name = batch?.name || fallbackName || "Batch";
  const image = batch?.previewImage || fallbackImage || "";

  const doEnroll = () => {
    enrollLocally(batchId);
    setToast("Enrolled! My Course khul gaya");
    setTimeout(() => setToast(""), 2400);
    navigate({ view: "enrolled" });
  };

  const tabs: { key: TabKey; label: string; icon: React.ReactNode }[] = [
    ...(enrolled ? [{ key: "live" as TabKey, label: "Live", icon: <Radio className="h-4 w-4" /> }] : []),
    { key: "subjects", label: "Subjects", icon: <BookOpen className="h-4 w-4" /> },
    { key: "announcements", label: "Updates", icon: <Megaphone className="h-4 w-4" /> },
    { key: "tests", label: "Tests", icon: <ClipboardList className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-10">
      <BackHeader title={name} onBack={back} logo={BRAND_LOGO} />

      <main className="mx-auto w-full max-w-4xl flex-1 space-y-4 px-4 pt-3 sm:px-6">
        {/* hero */}
        {loading ? (
          <Skel className="h-56" />
        ) : !batch ? (
          <EmptyBox title="Batch not found" hint="Ye batch catalog se hat gaya ho sakta hai." />
        ) : (
          <section className="ac-card overflow-hidden">
            <div className="relative aspect-[1.9] bg-black/20">
              <Thumb src={image} alt={batch.name} className="h-full w-full object-cover" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
              <span className="absolute left-3 top-3 rounded-full bg-[var(--ac-pw)] px-2.5 py-1 text-[10px] font-extrabold text-white">PW</span>
              <span className="absolute right-3 top-3 rounded-full bg-emerald-500 px-2.5 py-1 text-[10px] font-extrabold text-white">{batch.feeTotal === 0 ? "FREE" : "PAID ON PW"}</span>
            </div>
            <div className="space-y-3 p-4">
              <h2 className="ac-ink text-xl font-extrabold leading-snug tracking-tight">{batch.name}</h2>
              <p className="ac-muted flex items-center gap-1.5 text-[13px]"><Users2 className="h-4 w-4" /> {batch.byName || "Physics Wallah"}</p>
              <div className="ac-muted flex flex-wrap items-center gap-2 text-[12px]">
                {batch.language && <span className="ac-chip rounded-full px-2.5 py-1 font-semibold">{batch.language}</span>}
                {batch.startDate && <span className="ac-chip flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold"><CalendarDays className="h-3 w-3" /> {fmtDate(batch.startDate)} → {fmtDate(batch.endDate)}</span>}
              </div>
              {enrolled ? (
                <div className="flex gap-2">
                  <div className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500/15 text-sm font-extrabold text-emerald-600"><Check className="h-4 w-4" /> Enrolled</div>
                  <button onClick={() => { unenrollLocally(batchId); setTab("subjects"); }} aria-label="Leave batch" className="ac-card ac-ink flex h-11 w-11 cursor-pointer items-center justify-center"><LogOut className="h-4 w-4" /></button>
                </div>
              ) : (
                <button onClick={doEnroll} className="ac-btn h-12 w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#4B3DC4] to-[#7C6CFF] text-[15px] font-extrabold shadow-md shadow-[#5A4BDA]/30 active:scale-[0.99]">Enroll now — Free</button>
              )}
            </div>
          </section>
        )}

        {batch && <SegTabs tabs={tabs} active={tab} onChange={setTab} />}

        {batch && tab === "live" && enrolled && <LiveTab batchId={batchId} name={name} image={image} />}
        {tab === "subjects" && <SubjectsTab subjects={subjects} loading={loading} batchId={batchId} batchName={name} batchImage={image} />}
        {tab === "announcements" && <AnnouncementsTab batchId={batchId} />}
        {tab === "tests" && <TestsTab batchId={batchId} />}

        <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="ac-card ac-press ac-ink flex items-center justify-center gap-2.5 py-3 text-[13px] font-bold">
          <IconTile src={ICONS.link} size={32} />
          {BRAND_NAME} · Join Telegram for updates
        </a>
      </main>
      <Toast msg={toast} />
    </div>
  );
}

function LiveTab({ batchId, name, image }: { batchId: string; name: string; image: string }) {
  const [data, setData] = useState<LiveData | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/batches/${batchId}/live`)
      .then((r) => r.json())
      .then((d) => alive && setData(d?.success ? d : { live: [], upcoming: [], endedToday: [], endedYesterday: [] }))
      .catch(() => alive && setData({ live: [], upcoming: [], endedToday: [], endedYesterday: [] }));
    return () => { alive = false; };
  }, [batchId]);
  if (!data) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skel key={i} className="h-28" />)}</div>;
  return <LiveSections data={data} batch={{ id: batchId, name, image }} />;
}

function SubjectsTab({ subjects, loading, batchId, batchName, batchImage }: { subjects: SubjectItem[]; loading: boolean; batchId: string; batchName: string; batchImage: string }) {
  const { navigate } = useApp();
  if (loading) return <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skel key={i} className="h-20" />)}</div>;
  if (subjects.length === 0) return <EmptyBox icon={<img src={ICONS.bookOpen} alt="" className="h-9 w-9 object-contain" />} title="Abhi subjects publish nahi hue" hint="Thodi der baad check karo." />;
  return (
    <div className="space-y-3">
      {subjects.map((s) => (
        <FolderRow
          key={s.id}
          name={s.name}
          count={s.lectureCount}
          onOpen={() => navigate({ view: "subject", batchId, batchName, batchImage, subjectSlug: s.slug, subjectName: s.name })}
        />
      ))}
    </div>
  );
}

interface Announcement { id: string; description: string; createdAt: string; attachments: { name: string; url: string }[] }

function AnnouncementsTab({ batchId }: { batchId: string }) {
  const [items, setItems] = useState<Announcement[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/batches/${batchId}/announcements`)
      .then((r) => r.json())
      .then((d) => alive && setItems(d?.announcements ?? []))
      .catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [batchId]);
  if (items === null) return <Skel className="h-28" />;
  if (items.length === 0) return <EmptyBox icon={<img src={ICONS.megaphone} alt="" className="h-9 w-9 object-contain" />} title="Abhi koi announcement nahi" />;
  return (
    <div className="space-y-3">
      {items.map((a) => (
        <div key={a.id} className="ac-card p-4">
          <p className="ac-muted mb-2 flex items-center gap-2 text-xs font-semibold"><IconTile src={ICONS.megaphone} size={30} />{a.createdAt ? new Date(a.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : ""}</p>
          <div className="ac-ink line-clamp-6 text-sm" dangerouslySetInnerHTML={{ __html: sanitize(a.description) }} />
          {a.attachments.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {a.attachments.map((att) => (
                <a key={att.url} href={att.url} target="_blank" rel="noreferrer" className="ac-chip ac-ink inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold"><FileText className="h-3 w-3" /> {att.name}</a>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

interface TestItem { id: string; name: string; totalQuestions: number; marks: number; duration: string; type: string }

function TestsTab({ batchId }: { batchId: string }) {
  const [tests, setTests] = useState<TestItem[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/batches/${batchId}/tests`)
      .then((r) => r.json())
      .then((d) => alive && setTests(d?.tests ?? []))
      .catch(() => alive && setTests([]));
    return () => { alive = false; };
  }, [batchId]);
  if (tests === null) return <Skel className="h-28" />;
  if (tests.length === 0) return <EmptyBox icon={<img src={ICONS.notes} alt="" className="h-9 w-9 object-contain" />} title="Abhi koi test publish nahi hua" />;
  return (
    <div className="space-y-3">
      {tests.map((t) => (
        <div key={t.id} className="ac-card flex items-start gap-3.5 p-3.5">
          <IconTile src={ICONS.notes} size={52} />
          <div className="min-w-0 flex-1">
            <div className="mb-1 flex items-center justify-between gap-2"><span className="ac-pill rounded-full px-2.5 py-0.5 text-[10px] font-extrabold">{t.type}</span><span className="ac-muted text-[11px] font-semibold">{t.duration}</span></div>
            <h4 className="ac-ink text-[15px] font-bold leading-snug">{t.name}</h4>
            <p className="ac-muted mt-1 text-xs font-medium">{t.totalQuestions} Questions{t.marks ? ` · ${t.marks} marks` : ""}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function sanitize(html: string): string {
  if (!html) return "";
  return html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/ on\w+="[^"]*"/gi, "").replace(/ on\w+='[^']*'/gi, "");
}
