"use client";

import { useEffect, useState } from "react";
import { Send, X, BellRing, PlayCircle, FileText, ShieldCheck, BadgeCheck, Youtube, Instagram, MessageCircle, Sparkles } from "lucide-react";
import { BRAND_NAME, POPUP_BANNER, SOCIAL_LINKS, TELEGRAM_URL } from "@/lib/branding";

const CLOSE_DELAY_SECONDS = 8;
const GUEST = "guest";
const joinedKey = (uid: string) => `ashraf:telegram-joined:${uid}`;
const dismissedKey = (uid: string) => `ashraf:telegram-dismissed:${uid}`;

// Join popup: shown on each new browser session until the learner taps "Join".
// It can be closed after a short countdown.
export function TelegramPopup() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!localStorage.getItem(joinedKey(GUEST)) && !sessionStorage.getItem(dismissedKey(GUEST)));
    } catch { /* private mode */ }
  }, []);
  if (!show) return null;
  return <TelegramDialog uid={GUEST} />;
}

const PERKS = [
  { Icon: PlayCircle, short: "New lectures", text: "Naye batches aur classes ka turant update" },
  { Icon: FileText, short: "Notes & DPP", text: "Notes, DPP aur PDFs ek hi jagah, free" },
  { Icon: BellRing, short: "Live alerts", text: "Class shuru hone se pehle notification" },
];

const SOCIALS = [
  { label: "YouTube", href: SOCIAL_LINKS.youtube, Icon: Youtube, color: "#FF3B30" },
  { label: "Instagram", href: SOCIAL_LINKS.instagram, Icon: Instagram, color: "#F058A4" },
  { label: "WhatsApp", href: SOCIAL_LINKS.whatsappChannel, Icon: MessageCircle, color: "#34D27B" },
];

function TelegramDialog({ uid }: { uid: string }) {
  const [open, setOpen] = useState(true);
  const [left, setLeft] = useState(CLOSE_DELAY_SECONDS);

  useEffect(() => {
    if (!open || left <= 0) return;
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [open, left]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!open) return null;

  const join = () => {
    try { localStorage.setItem(joinedKey(uid), "1"); } catch { /* ignore */ }
    window.open(TELEGRAM_URL, "_blank", "noopener,noreferrer");
    setOpen(false);
  };
  const close = () => {
    if (left > 0) return;
    try { sessionStorage.setItem(dismissedKey(uid), "1"); } catch { /* ignore */ }
    setOpen(false);
  };
  const progress = ((CLOSE_DELAY_SECONDS - left) / CLOSE_DELAY_SECONDS) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tg-title"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#030208]/80 backdrop-blur-md sm:items-center sm:p-6"
    >
      <section
        className="ac-sheet ac-tg-card relative flex max-h-[100dvh] w-full max-w-md flex-col overflow-hidden rounded-t-[30px] text-white sm:max-h-[94vh] sm:rounded-[28px] md:max-w-none md:overflow-y-auto"
        style={{
          background: "linear-gradient(180deg,#14102E 0%,#0B0919 100%)",
          boxShadow: "0 0 0 1px rgba(255,255,255,.08), 0 30px 90px rgba(20,10,80,.6)",
        }}
      >
        {/* 16:9 thumbnail — shown whole, never cropped */}
        <div className="relative shrink-0 bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={POPUP_BANNER} alt={`${BRAND_NAME} — Education should be free for everyone`} className="block aspect-video w-full object-cover" draggable={false} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[#14102E] to-transparent" />
          <span className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/50 sm:hidden" />
          {/* close with countdown ring */}
          <button
            type="button"
            onClick={close}
            disabled={left > 0}
            aria-label={left > 0 ? `Close available in ${left} seconds` : "Close"}
            className="absolute right-3 top-4 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition enabled:hover:bg-black/80 disabled:cursor-not-allowed md:right-4 md:top-4 md:h-11 md:w-11"
          >
            <svg viewBox="0 0 36 36" className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="18" cy="18" r="16" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2.5" />
              <circle cx="18" cy="18" r="16" fill="none" stroke="#FFD60A" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={`${(progress / 100) * 100.5} 100.5`} style={{ transition: "stroke-dasharray 1s linear" }} />
            </svg>
            <span className="relative text-[12px] font-extrabold tabular-nums">{left > 0 ? left : <X className="h-4 w-4" />}</span>
          </button>
        </div>

        {/* info bar */}
        <div className="grid min-h-0 gap-4 px-5 pb-[max(18px,env(safe-area-inset-bottom))] pt-3 md:grid-cols-[1.15fr_1fr] md:items-center md:gap-8 md:px-8 md:pb-6 md:pt-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFD60A]">
              <BadgeCheck className="h-4 w-4" /> Official Telegram
            </div>
            <h2 id="tg-title" className="mt-1 text-[22px] font-extrabold leading-[1.1] tracking-tight md:text-[28px]">
              Join <span className="bg-gradient-to-r from-[#FFD60A] to-[#FF9F0A] bg-clip-text text-transparent">{BRAND_NAME}</span>
            </h2>
            <p className="mt-1 text-[13px] leading-snug text-white/60 md:text-[14px]">Study updates, live class alerts aur free resources — sabse pehle yahin.</p>

            <ul className="mt-3 grid grid-cols-3 gap-2">
              {PERKS.map(({ Icon, short, text }) => (
                <li key={short} title={text} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/[0.06] px-1.5 py-2.5 text-center ring-1 ring-white/10 md:flex-row md:gap-2.5 md:px-3 md:text-left">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#6A5BEA] to-[#3D2FB5] text-white shadow-lg shadow-[#5A4BDA]/30"><Icon className="h-4 w-4" /></span>
                  <span className="text-[12px] font-bold leading-tight md:text-[13px]">{short}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <button
              type="button"
              onClick={join}
              className="relative flex h-[54px] w-full cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#1D8FE0] via-[#229ED9] to-[#2AC0F2] text-[16px] font-extrabold text-white shadow-[0_10px_30px_rgba(34,158,217,.45)] transition hover:brightness-110 active:scale-[0.98] md:h-14"
            >
              <span className="ac-bar pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
              <Send className="relative h-5 w-5" /> <span className="relative">Join on Telegram</span>
              <Sparkles className="relative h-4 w-4 text-[#FFD60A]" />
            </button>

            <div className="mt-3 flex items-center gap-3">
              <span className="text-[11.5px] font-semibold text-white/45">Follow bhi karo</span>
              <span className="h-px flex-1 bg-white/10" />
              {SOCIALS.map(({ label, href, Icon, color }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.07] ring-1 ring-white/10 transition hover:bg-white/15 active:scale-90">
                  <Icon className="h-[18px] w-[18px]" style={{ color }} />
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={close}
              disabled={left > 0}
              className="mx-auto mt-2 flex cursor-pointer items-center justify-center gap-1.5 py-1.5 text-[11.5px] font-semibold text-white/40 enabled:text-white/60 enabled:hover:text-white disabled:cursor-default"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> {left > 0 ? `${left} second baad close kar sakte ho` : "Baad me · close karo"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
