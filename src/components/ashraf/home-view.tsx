"use client";

import { useCallback, useMemo, useState } from "react";
import { BookOpen, Radio, NotebookPen, Search, ChevronRight, ChevronDown, Send, X, Play, GraduationCap, Sparkles } from "lucide-react";
import { useApp } from "@/lib/store";
import { enrollLocally } from "@/lib/local-enrollments";
import { HOME_BANNERS, PLATFORM_NAME, TELEGRAM_URL, BRAND_NAME, BRAND_LOGO } from "@/lib/branding";
import { CLASS_OPTIONS, getClassOption, matchesClass, useClassChoice, useEnrolledIds } from "@/lib/classes";
import { newestFirst, useCatalog } from "@/lib/catalog";
import { BatchCard, type CatalogBatch } from "./batch-card";
import { Carousel } from "./carousel";
import { EmptyBox, ICONS, Skel, Thumb, Toast } from "./ui";

const PAGE = 12;
const SUBJECT_CHIPS = [
  { label: "Physics", src: "/icons/physics.png", tint: "#E8EEFF" },
  { label: "Chemistry", src: "/icons/chemistry.png", tint: "#FFF1D6" },
  { label: "Maths", src: "/icons/math.png", tint: "#FFE9EE" },
  { label: "Biology", src: "/icons/biology.png", tint: "#E3F7EA" },
  { label: "English", src: "/icons/english.png", tint: "#F0E8FF" },
  { label: "Computer", src: "/icons/computer.png", tint: "#E6F4FF" },
  { label: "Sport", src: "/icons/sport.png", tint: "#E1F0FF" },
  { label: "PE", src: "/icons/pe.png", tint: "#FFF4D6" },
];
const QUICK_CLASSES = ["9", "10", "11", "12", "jee", "neet", "drop"];

/** Shown while banners load, and whenever none of them can be loaded. */
function BannerFallback() {
  return (
    <div className="relative flex aspect-video w-full items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#2E2392] via-[#4B3DC4] to-[#7C6CFF] px-5 text-white shadow-md shadow-[#5A4BDA]/25">
      <div className="pointer-events-none absolute -right-8 -top-10 h-40 w-40 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-12 right-10 h-32 w-32 rounded-full bg-[#FFD60A]/20" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BRAND_LOGO} alt="" className="relative h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white/40 sm:h-20 sm:w-20" />
      <div className="relative min-w-0">
        <p className="truncate text-[19px] font-extrabold leading-tight sm:text-2xl">{PLATFORM_NAME}</p>
        <p className="mt-1 text-[12.5px] font-medium text-white/80 sm:text-sm">Free batches &amp; lectures</p>
        <p className="mt-0.5 text-[12px] font-bold text-[#FFD60A]">By {BRAND_NAME}</p>
      </div>
    </div>
  );
}

function Banner({ src, i, onFail }: { src: string; i: number; onFail: () => void }) {
  const [ready, setReady] = useState(false);
  // A cached / server-rendered image can finish before React attaches onLoad, which left the slide blank.
  const imgRef = useCallback((el: HTMLImageElement | null) => {
    if (el && el.complete && el.naturalWidth > 0) setReady(true);
  }, []);
  return (
    <div className="group relative aspect-video w-full overflow-hidden rounded-[20px] bg-[#14104A] shadow-lg shadow-[#5A4BDA]/25 ring-1 ring-black/5">
      {!ready && <div className="ac-chip absolute inset-0 animate-pulse" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={`Banner ${i + 1}`}
        decoding="async"
        loading="eager"
        draggable={false}
        onLoad={() => setReady(true)}
        onError={onFail}
        className={`absolute inset-0 h-full w-full select-none object-cover transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}
      />
      <div className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-white/10" />
    </div>
  );
}

function SectionTitle({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h2 className="ac-ink flex items-start gap-2.5 text-[20px] font-extrabold leading-tight">
        <span className="mt-1 h-[22px] w-1.5 shrink-0 rounded-full bg-gradient-to-b from-[#5A4BDA] to-[#FFD60A]" />
        <span>{title}
        {sub && <span className="ac-muted block text-[12.5px] font-semibold">{sub}</span>}</span>
      </h2>
      {action}
    </div>
  );
}

export function HomeView() {
  const { navigate, searchQuery, setSearchQuery, setClassSheetOpen } = useApp();
  const { batches, loading, error } = useCatalog();
  const [visible, setVisible] = useState(PAGE);
  const [toast, setToast] = useState("");
  const [badBanners, setBadBanners] = useState<string[]>([]);
  const [cls, setCls] = useClassChoice();
  const opt = getClassOption(cls);
  const enrolledIds = useEnrolledIds();
  const enrolled = useMemo(() => new Set(enrolledIds), [enrolledIds]);

  const showToast = (m: string) => { setToast(m); setTimeout(() => setToast(""), 2400); };

  const open = (b: CatalogBatch) => navigate({ view: "batch", batchId: b._id, batchName: b.name, batchImage: b.previewImage });
  // Enrolling opens the My Course section straight away.
  const enroll = (b: CatalogBatch) => {
    enrollLocally(b._id);
    showToast("Enrolled! My Course khul gaya");
    navigate({ view: "enrolled" });
  };

  const q = searchQuery.trim().toLowerCase();
  const newest = useMemo(() => newestFirst(batches), [batches]);
  const classBatches = useMemo(() => (opt ? newest.filter((b) => matchesClass(b.name, opt)) : []), [newest, opt]);
  const mine = useMemo(() => batches.filter((b) => enrolled.has(b._id)), [batches, enrolled]);
  const results = useMemo(
    () => (q ? newest.filter((b) => `${b.name} ${b.byName} ${b.language ?? ""}`.toLowerCase().includes(q)) : []),
    [newest, q]
  );

  const tiles = [
    { label: "All Courses", hint: "Saare batches dekho", Icon: BookOpen, img: ICONS.bookRed, circle: "bg-gradient-to-br from-[#3D2FB5] to-[#5A4BDA] text-white", onClick: () => navigate({ view: "courses" }) },
    { label: "My Course", hint: "Jo tumne join kiye", Icon: NotebookPen, img: ICONS.bookOpen, circle: "bg-gradient-to-br from-[#FFB300] to-[#FFD60A] text-[#1A1405]", onClick: () => navigate({ view: "enrolled" }), badge: enrolledIds.length },
    { label: "Live Class", hint: "Live & schedule", Icon: Radio, img: ICONS.live, circle: "bg-gradient-to-br from-[#DC2626] to-[#F87171] text-white", onClick: () => navigate({ view: "live" }) },
  ];

  const grid = "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 pb-28 pt-4 sm:px-6 md:space-y-8 md:pb-14 md:pt-6 lg:px-8">
      {/* Slide banners (a slide that cannot load is removed, never left blank) */}
      {HOME_BANNERS.every((b) => badBanners.includes(b)) ? (
        <BannerFallback />
      ) : (
        <Carousel
          key={badBanners.length}
          dots
          arrows
          interval={3500}
          itemClass="w-[90%] sm:w-[72%] md:w-[56%] lg:w-[48%] xl:w-[40%]"
          items={HOME_BANNERS.filter((b) => !badBanners.includes(b)).map((src, i) => (
            <Banner key={src} src={src} i={i} onFail={() => setBadBanners((x) => (x.includes(src) ? x : [...x, src]))} />
          ))}
        />
      )}

      {/* Search */}
      <label className="ac-card mx-auto flex h-12 w-full items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#5A4BDA]/40 lg:h-14 lg:max-w-3xl lg:rounded-full lg:px-6 lg:text-base">
        <Search className="ac-muted h-[18px] w-[18px]" />
        <input
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setVisible(PAGE); }}
          placeholder="Batch search karo (Lakshya, Yakeen, Arjuna…)"
          className="ac-ink w-full bg-transparent text-sm outline-none placeholder:opacity-60"
          aria-label="Search batches"
        />
        {searchQuery && (
          <button onClick={() => setSearchQuery("")} aria-label="Clear search" className="ac-muted flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full"><X className="h-4 w-4" /></button>
        )}
      </label>

      {q ? (
        <section className="space-y-3">
          <SectionTitle title="Search results" sub={`${results.length} batches for “${searchQuery.trim()}”`} />
          {loading ? (
            <div className={grid}>{Array.from({ length: 3 }).map((_, i) => <Skel key={i} className="h-72" />)}</div>
          ) : results.length === 0 ? (
            <EmptyBox title="Koi batch nahi mila" hint="Dusra naam try karo ya spelling check karo." />
          ) : (
            <>
              <div className={grid}>
                {results.slice(0, visible).map((b) => <BatchCard key={b._id} batch={b} enrolled={enrolled.has(b._id)} onOpen={() => open(b)} onEnroll={() => enroll(b)} />)}
              </div>
              {visible < results.length && <LoadMore onClick={() => setVisible((v) => v + PAGE)} />}
            </>
          )}
        </section>
      ) : (
        <>
          {/* Quick tiles */}
          <div className="grid grid-cols-3 gap-3 lg:gap-5">
            {tiles.map(({ label, hint, Icon, img, circle, onClick, badge }: { label: string; hint: string; Icon: typeof BookOpen; img?: string; circle: string; onClick: () => void; badge?: number }) => (
              <button key={label} onClick={onClick} className="ac-card ac-press flex cursor-pointer flex-col items-center gap-2.5 rounded-3xl px-1 py-4 sm:py-5 lg:flex-row lg:justify-start lg:gap-4 lg:px-6 lg:py-5 lg:transition lg:hover:-translate-y-0.5 lg:hover:shadow-xl">
                <span className={img ? "ac-tile ac-tile-art relative flex h-[54px] w-[54px] items-center justify-center rounded-2xl shadow-md sm:h-[60px] sm:w-[60px]" : `relative flex h-[54px] w-[54px] items-center justify-center rounded-full shadow-md sm:h-[60px] sm:w-[60px] ${circle}`}>
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={img} alt="" draggable={false} className="max-h-[70%] max-w-[78%] select-none object-contain" />
                  ) : (
                    <Icon className="h-6 w-6 sm:h-7 sm:w-7" />
                  )}
                  {!!badge && badge > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-extrabold text-white">{badge}</span>}
                </span>
                <span className="ac-ink text-center text-[11.5px] font-bold leading-tight sm:text-sm lg:text-left lg:text-[17px]">{label}<span className="ac-muted hidden text-[12.5px] font-medium lg:block">{hint}</span></span>
              </button>
            ))}
          </div>

          {/* Explore by subject (tap = search batches) */}
          <section className="space-y-3">
            <SectionTitle title="Explore subjects" sub="Subject chuno, batches dhundo" />
            <div className="ac-no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {SUBJECT_CHIPS.map(({ label, src, tint }) => (
                <button key={label} onClick={() => { setSearchQuery(label); setVisible(PAGE); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="ac-card ac-press flex w-[132px] shrink-0 cursor-pointer flex-col overflow-hidden rounded-2xl text-left">
                  <span className="flex h-[92px] items-center justify-center p-2.5" style={{ background: `linear-gradient(145deg,#fff,${tint})` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" draggable={false} className="max-h-full max-w-full select-none object-contain" />
                  </span>
                  <span className="ac-ink px-3 py-2 text-[12.5px] font-extrabold">{label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Continue learning (enrolled) */}
          {mine.length > 0 && (
            <section className="space-y-3">
              <SectionTitle
                title="Continue learning"
                sub={`${mine.length} enrolled ${mine.length === 1 ? "course" : "courses"}`}
                action={<button onClick={() => navigate({ view: "enrolled" })} className="flex shrink-0 cursor-pointer items-center gap-1 text-sm font-extrabold text-[#5A4BDA]">My Course <ChevronRight className="h-4 w-4" /></button>}
              />
              <Carousel
                interval={4500}
                itemClass="w-[88%] sm:w-[60%] lg:w-[40%]"
                items={mine.map((b) => (
                  <button key={b._id} onClick={() => open(b)} className="ac-card ac-press flex w-full cursor-pointer items-center gap-3 p-3 text-left">
                    <span className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-xl bg-black/10 sm:w-32">
                      <Thumb src={b.previewImage} alt="" className="h-full w-full object-cover" />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#5A4BDA] text-white shadow"><Play className="ml-0.5 h-3.5 w-3.5 fill-current" /></span>
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="ac-ink line-clamp-2 block text-[14px] font-bold leading-snug">{b.name}</span>
                      <span className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[#DC2626]"><Radio className="h-3 w-3" /> Live + lectures</span>
                    </span>
                  </button>
                ))}
              />
            </section>
          )}

          {/* Batches for your class */}
          <section id="ac-batches" className="space-y-3">
            <SectionTitle
              title={opt ? `${opt.label} Batches` : "Pick your class"}
              sub={opt ? `${loading ? "Loading…" : `${classBatches.length} batches`} · ${PLATFORM_NAME}` : "Apni class chuno — uske batches yahan dikhenge"}
              action={<button onClick={() => setClassSheetOpen(true)} className="ac-btn shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold shadow-md shadow-[#5A4BDA]/25">{opt ? "CHANGE CLASS" : "SELECT CLASS"}</button>}
            />

            {/* quick class chips — class selection stays inside Home */}
            <div className="ac-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              {QUICK_CLASSES.map((id) => {
                const o = CLASS_OPTIONS.find((c) => c.id === id);
                if (!o) return null;
                const on = cls === id;
                return (
                  <button key={id} onClick={() => { setCls(on ? "all" : id); setVisible(PAGE); }} className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-[13px] font-bold transition ${on ? "border-[#5A4BDA] bg-[#5A4BDA] text-white shadow-md shadow-[#5A4BDA]/30" : "ac-card ac-ink"}`}>
                    {o.label}
                  </button>
                );
              })}
              <button onClick={() => setClassSheetOpen(true)} className="ac-card ac-ink flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-4 py-2 text-[13px] font-bold">More <ChevronDown className="h-3.5 w-3.5" /></button>
            </div>

            {loading ? (
              <div className={grid}>{Array.from({ length: 3 }).map((_, i) => <Skel key={i} className="h-72" />)}</div>
            ) : error ? (
              <EmptyBox title="Batches unavailable" hint={error} />
            ) : !opt ? (
              <button onClick={() => setClassSheetOpen(true)} className="ac-card ac-press flex w-full cursor-pointer items-center gap-4 border-dashed p-5 text-left">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ECE9FF] text-[#5A4BDA]"><GraduationCap className="h-6 w-6" /></span>
                <span className="min-w-0 flex-1">
                  <span className="ac-ink block text-[15px] font-bold">Class select nahi hai</span>
                  <span className="ac-muted block text-xs">Tap karke apni class / exam chuno ya neeche latest batches dekho.</span>
                </span>
                <ChevronRight className="ac-muted h-5 w-5" />
              </button>
            ) : classBatches.length === 0 ? (
              <EmptyBox title="Koi batch nahi mila" hint={`${opt.label} ke liye abhi koi batch nahi. Class badal ke dekho.`} />
            ) : (
              <>
                <div className={grid}>
                  {classBatches.slice(0, visible).map((b) => <BatchCard key={b._id} batch={b} enrolled={enrolled.has(b._id)} onOpen={() => open(b)} onEnroll={() => enroll(b)} />)}
                </div>
                {visible < classBatches.length && <LoadMore onClick={() => setVisible((v) => v + PAGE)} />}
              </>
            )}
          </section>

          {/* Latest batches: slides by itself */}
          <section className="space-y-3">
            <SectionTitle
              title="Latest Batches"
              sub="Naye aaye hue Physics Wallah batches"
              action={<button onClick={() => navigate({ view: "courses" })} className="flex shrink-0 cursor-pointer items-center gap-1 text-sm font-extrabold text-[#5A4BDA]">See all <ChevronRight className="h-4 w-4" /></button>}
            />
            {loading ? (
              <Skel className="h-72" />
            ) : (
              <Carousel
                interval={3200}
                dots
                itemClass="w-[88%] sm:w-[46%] lg:w-[31.5%]"
                items={newest.slice(0, 10).map((b) => <BatchCard key={b._id} batch={b} enrolled={enrolled.has(b._id)} onOpen={() => open(b)} onEnroll={() => enroll(b)} />)}
              />
            )}
          </section>

          {/* Brand strip */}
          <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="ac-hero-grad relative flex items-center gap-4 overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-[#5A4BDA]/25">
            <span className="absolute -right-8 -top-10 h-40 w-40 rounded-full bg-[#FFD60A]/25 blur-3xl" />
            <img src={BRAND_LOGO} alt={BRAND_NAME} className="relative h-14 w-14 shrink-0 rounded-2xl border border-white/30 object-cover" />
            <span className="relative min-w-0 flex-1 leading-tight">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD60A]"><Sparkles className="h-3.5 w-3.5" /> Free learning</span>
              <span className="block text-lg font-extrabold">{PLATFORM_NAME} · {BRAND_NAME}</span>
              <span className="block text-[12.5px] text-white/80">Updates aur naye batches ke liye Telegram join karo.</span>
            </span>
            <span className="relative hidden shrink-0 items-center gap-2 rounded-xl bg-[#FFD60A] px-4 py-2.5 text-sm font-extrabold text-[#1A1405] sm:flex"><Send className="h-4 w-4" /> Join</span>
          </a>
        </>
      )}
      <Toast msg={toast} />
    </div>
  );
}

function LoadMore({ onClick }: { onClick: () => void }) {
  return (
    <div className="flex justify-center pt-2">
      <button onClick={onClick} className="ac-btn flex cursor-pointer items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold shadow-md shadow-[#5A4BDA]/25">Load more <ChevronDown className="h-4 w-4" /></button>
    </div>
  );
}
