"use client";

import {
  MapPin, Code2, Palette, Smartphone, Globe, Youtube, Instagram, Send, MessageCircle,
  Sparkles, BadgeCheck, ExternalLink, Layers, Zap, ShieldCheck, Rocket, Mail,
  GraduationCap, PlayCircle, Film,
} from "lucide-react";
import { BRAND_LOGO, BRAND_NAME, SOCIAL_LINKS } from "@/lib/branding";

const SKILLS = [
  { Icon: Code2, name: "Web Development", desc: "Scalable web applications with React, Next.js and TypeScript, backed by edge-ready APIs." },
  { Icon: Smartphone, name: "App Development", desc: "Mobile-first, installable experiences that stay fast on every network." },
  { Icon: Palette, name: "UI/UX Design", desc: "Clear navigation, accessible layouts and polished, consistent interfaces." },
  { Icon: Sparkles, name: "Brand & Graphic Design", desc: "Logos, thumbnails and visual identity systems built around your brand." },
];

const STATS = [
  { value: "148K+", label: "YouTube subscribers" },
  { value: "5+ years", label: "Social media experience" },
  { value: "3M+", label: "Views on 13 reels" },
  { value: "5K+", label: "Followers in the first month" },
];

const BUILDS = [
  { Icon: GraduationCap, title: "Educational platforms", desc: "Batch, subject and chapter flows that students can follow without a tutorial." },
  { Icon: PlayCircle, title: "Video streaming pipelines", desc: "Custom players with resume, quality control and a fallback when a stream fails." },
  { Icon: Smartphone, title: "Mobile-first interfaces", desc: "Thumb-friendly navigation and typography that stays readable on small screens." },
  { Icon: Film, title: "Thumbnails & video edits", desc: "Channel thumbnails and edits made on mobile with Pixellab, PicsArt and AI tools." },
];

const STACK = ["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "REST APIs", "Cloudflare", "Firebase"];

const PRINCIPLES = [
  { Icon: Zap, title: "Performance first", desc: "Lightweight pages and optimised streaming for smooth playback." },
  { Icon: Layers, title: "Clean architecture", desc: "Maintainable, well-structured code that is easy to extend." },
  { Icon: ShieldCheck, title: "Reliable by design", desc: "Graceful fallbacks so the experience keeps working when a service doesn't." },
  { Icon: Rocket, title: "Built to ship", desc: "Rapid delivery from idea to a production-ready release." },
];

const LINKS = [
  { label: "Telegram", hint: "Batches, updates & direct support", href: SOCIAL_LINKS.telegram, Icon: Send, tint: "#229ED9" },
  { label: "YouTube", hint: "Tutorials & project showcases", href: SOCIAL_LINKS.youtube, Icon: Youtube, tint: "#FF0000" },
  { label: "Instagram", hint: "@ashraf_cyberx", href: SOCIAL_LINKS.instagram, Icon: Instagram, tint: "#E1306C" },
  { label: "WhatsApp Channel", hint: "Instant announcements", href: SOCIAL_LINKS.whatsappChannel, Icon: MessageCircle, tint: "#25D366" },
];

function SectionTitle({ Icon, children }: { Icon: typeof Code2; children: React.ReactNode }) {
  return (
    <h3 className="ac-ink flex items-center gap-2 text-[16px] font-extrabold tracking-tight">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: "var(--ac-circle)", color: "var(--ac-accent)" }}>
        <Icon className="h-4 w-4" />
      </span>
      {children}
    </h3>
  );
}

/** Developer profile page. */
export function DeveloperView() {
  return (
    <div className="flex min-h-screen flex-col pb-28 md:pb-12">
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 pt-4 sm:px-6 md:space-y-8 md:pt-6 lg:px-8">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#1B1466] via-[#3A2DB0] to-[#6B5BF2] p-6 text-white shadow-lg sm:p-9 lg:p-12">
          <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-[#FFD60A]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "18px 18px" }} />

          <div className="relative grid gap-7 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-12">
            <div className="mx-auto shrink-0 rounded-full bg-gradient-to-br from-[#FFD60A] via-[#FFB300] to-white/70 p-[3px] shadow-2xl lg:mx-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={BRAND_LOGO} alt={`Ashraf Ali - ${BRAND_NAME}`} className="h-28 w-28 rounded-full border-[3px] border-[#1B1466] bg-black object-cover object-top sm:h-36 sm:w-36 lg:h-44 lg:w-44" />
            </div>

            <div className="min-w-0 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[12px] font-semibold text-[#FFD60A]">
                <Sparkles className="h-3.5 w-3.5" /> Founder &amp; Lead Developer
              </span>
              <h2 className="mt-3 flex items-center justify-center gap-2 text-3xl font-extrabold tracking-tight sm:text-4xl lg:justify-start lg:text-5xl">
                Ashraf Ali <BadgeCheck className="h-6 w-6 text-[#FFD60A] lg:h-8 lg:w-8" />
              </h2>
              <p className="mt-1.5 text-[15px] font-semibold text-white/90 lg:text-lg">Full-Stack Developer &amp; UI/UX Designer · {BRAND_NAME}</p>
              <p className="mt-1.5 flex items-center justify-center gap-1.5 text-[13px] text-white/70 lg:justify-start"><MapPin className="h-3.5 w-3.5" /> Champaran, Bihar, India</p>

              <p className="mx-auto mt-5 max-w-2xl text-[14px] leading-relaxed text-white/85 lg:mx-0 lg:text-[15.5px]">
                I design and build learning platforms, video streaming experiences and clean, mobile-first
                interfaces for students, with a focus on speed, simplicity and a polished experience.
              </p>

              <div className="mt-6 flex flex-wrap justify-center gap-2.5 lg:justify-start">
                <a href={SOCIAL_LINKS.telegram} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#FFD60A] px-5 text-[14px] font-extrabold text-[#1A1405] shadow-md transition hover:brightness-105 active:scale-[0.98]">
                  <Mail className="h-4 w-4" /> Get in touch
                </a>
                <a href={SOCIAL_LINKS.youtube} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 text-[14px] font-bold text-white transition hover:bg-white/15 active:scale-[0.98]">
                  <Youtube className="h-4 w-4" /> Watch my work
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Numbers */}
        <section aria-label="Channel highlights" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STATS.map(({ value, label }) => (
            <div key={label} className="ac-card px-4 py-4 text-center lg:py-5">
              <p className="text-[26px] font-extrabold leading-none tracking-tight lg:text-[32px]" style={{ color: "var(--ac-accent)" }}>{value}</p>
              <p className="ac-muted mt-2 text-[12.5px] leading-snug">{label}</p>
            </div>
          ))}
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-8">
          {/* left column */}
          <div className="min-w-0 space-y-7">
            <section className="space-y-3">
              <SectionTitle Icon={Code2}>Core expertise</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {SKILLS.map(({ Icon, name, desc }) => (
                  <div key={name} className="ac-card flex items-start gap-3.5 p-4">
                    <span className="ac-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"><Icon className="h-5 w-5" /></span>
                    <div className="min-w-0">
                      <h4 className="ac-ink text-[14.5px] font-bold">{name}</h4>
                      <p className="ac-muted mt-1 text-[12.5px] leading-snug">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <SectionTitle Icon={Rocket}>What I build</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {BUILDS.map(({ Icon, title, desc }) => (
                  <div key={title} className="ac-card p-4">
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-[18px] w-[18px]" style={{ color: "var(--ac-accent)" }} />
                      <h4 className="ac-ink text-[14px] font-bold">{title}</h4>
                    </div>
                    <p className="ac-muted mt-1.5 text-[12.5px] leading-snug">{desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <SectionTitle Icon={ShieldCheck}>How I build</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {PRINCIPLES.map(({ Icon, title, desc }) => (
                  <div key={title} className="ac-card p-4">
                    <div className="flex items-center gap-2.5">
                      <Icon className="h-[18px] w-[18px]" style={{ color: "var(--ac-accent)" }} />
                      <h4 className="ac-ink text-[14px] font-bold">{title}</h4>
                    </div>
                    <p className="ac-muted mt-1.5 text-[12.5px] leading-snug">{desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* right column (stays in view while the left one scrolls on desktop) */}
          <div className="min-w-0 space-y-7 lg:sticky lg:top-24">
            <section className="space-y-3">
              <SectionTitle Icon={Layers}>Technology stack</SectionTitle>
              <div className="ac-card flex flex-wrap gap-2 p-4">
                {STACK.map((t) => (
                  <span key={t} className="ac-chip ac-accent rounded-full px-3.5 py-1.5 text-[12px] font-bold">{t}</span>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <SectionTitle Icon={Globe}>Connect with me</SectionTitle>
              <div className="ac-card overflow-hidden">
                {LINKS.map(({ label, hint, href, Icon, tint }) => (
                  <a key={label} href={href} target="_blank" rel="noreferrer" className="ac-hov flex items-center gap-4 border-t px-4 py-3.5 transition-colors first:border-t-0" style={{ borderColor: "var(--ac-line)" }}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl" style={{ background: `${tint}1F`, color: tint }}><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="ac-ink block text-[15px] font-bold">{label}</span>
                      <span className="ac-muted block truncate text-xs">{hint}</span>
                    </span>
                    <ExternalLink className="ac-muted h-4 w-4 shrink-0" />
                  </a>
                ))}
              </div>
            </section>
          </div>
        </div>

        <p className="ac-muted pb-2 text-center text-[11.5px]">Designed &amp; developed by Ashraf Ali · {BRAND_NAME}</p>
      </main>
    </div>
  );
}
