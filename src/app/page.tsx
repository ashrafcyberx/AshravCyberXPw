"use client";

import { useEffect } from "react";
import { useApp, bindRouter } from "@/lib/store";
import { BRAND_NAME, PLATFORM_NAME } from "@/lib/branding";
import { AppHeader, BottomNav } from "@/components/ashraf/chrome";
import { HomeView } from "@/components/ashraf/home-view";
import { CoursesView } from "@/components/ashraf/courses-view";
import { ClassSheet } from "@/components/ashraf/class-sheet";
import { EnrolledView } from "@/components/ashraf/enrolled-view";
import { DeveloperView } from "@/components/ashraf/developer-view";
import { LiveView } from "@/components/ashraf/live-view";
import { BatchDetail } from "@/components/ashraf/batch-detail";
import { SubjectView } from "@/components/ashraf/subject-view";
import { TopicView } from "@/components/ashraf/topic-view";
import { WatchView } from "@/components/study-bison/player-view";
import { LeaderboardView } from "@/components/study-bison/leaderboard-view";
import { ProfileView } from "@/components/study-bison/profile-view";
import { PdfViewerView } from "@/components/study-bison/pdf-viewer";
import { AboutView } from "@/components/study-bison/about-view";
import { AuthGate } from "@/components/study-bison/auth-gate";
import { AdsSection } from "@/components/study-bison/ads-section";
import { TelegramPopup } from "@/components/study-bison/telegram-popup";
import { Splash } from "@/components/ashraf/splash";
import { useTheme } from "@/lib/theme";

// Views that can use the light Physics Wallah look; the rest (PDF, rank…) stay dark.
const PW_VIEWS = new Set(["home", "courses", "enrolled", "live", "developer", "batch", "subject", "topic"]);
// Views that follow the light / dark switch (the watch page is themed too; PDF / rank stay dark).
const THEMED_VIEWS = new Set([...PW_VIEWS, "watch"]);
// Views that show the global top bar with the class picker (others draw their own back-header).
const TOPBAR_VIEWS = new Set(["home", "courses", "enrolled", "live", "developer", "leaderboard", "profile", "about"]);
// Views that show the mobile bottom navigation.
const BOTTOM_VIEWS = new Set(["home", "courses", "enrolled", "live", "developer", "leaderboard", "profile", "about"]);

export default function Page() {
  const { view, batchId, subjectSlug, topicId, contentId } = useApp();

  // Bind hash <-> store once (also restores deep links on load)
  useEffect(() => bindRouter(), []);

  // Theme: light PW app look vs dark (user choice, remembered on this device)
  const themeMode = useTheme((s) => s.mode);
  useEffect(() => { useTheme.getState().hydrate(); }, []);
  useEffect(() => {
    const light = themeMode === "light" && THEMED_VIEWS.has(view);
    const root = document.documentElement;
    root.classList.toggle("theme-pw", light);
    root.style.colorScheme = light ? "light" : "dark";
  }, [view, themeMode]);

  // Keep document.title in sync with the current view
  useEffect(() => {
    const s = useApp.getState();
    const titles: Record<string, string> = {
      home: `${PLATFORM_NAME} — ${BRAND_NAME}`,
      courses: `All Courses · ${BRAND_NAME}`,
      enrolled: `My Course · ${BRAND_NAME}`,
      developer: `Developer Info · ${BRAND_NAME}`,
      live: `Live & Schedule · ${BRAND_NAME}`,
      batch: `${s.batchName ?? "Batch"} · ${BRAND_NAME}`,
      subject: `${s.subjectName ?? "Subject"} · ${BRAND_NAME}`,
      topic: `${s.topicName ?? "Chapter"} · ${BRAND_NAME}`,
      watch: `${s.lectureTitle ?? "Lecture"} · ${BRAND_NAME}`,
      leaderboard: `Leaderboard · ${BRAND_NAME}`,
      profile: `Profile · ${BRAND_NAME}`,
      about: `About · ${BRAND_NAME}`,
      pdf: `${s.lectureTitle ?? "PDF"} · ${BRAND_NAME}`,
    };
    document.title = titles[view] ?? `${PLATFORM_NAME} — ${BRAND_NAME}`;
  }, [view]);

  let body: React.ReactNode;
  if (view === "leaderboard") body = <LeaderboardView />;
  else if (view === "profile") body = <ProfileView />;
  else if (view === "about") body = <AboutView />;
  else if (view === "pdf") body = <PdfViewerView />;
  else if (view === "courses") body = <CoursesView />;
  else if (view === "enrolled") body = <EnrolledView />;
  else if (view === "live") body = <LiveView />;
  else if (view === "developer") body = <DeveloperView />;
  else if (view === "batch" && batchId) body = <BatchDetail key={batchId} batchId={batchId} />;
  else if (view === "subject" && batchId && subjectSlug) body = <SubjectView key={`${batchId}:${subjectSlug}`} batchId={batchId} subjectSlug={subjectSlug} />;
  else if (view === "topic" && batchId && subjectSlug && topicId) body = <TopicView key={`${batchId}:${subjectSlug}:${topicId}`} batchId={batchId} subjectSlug={subjectSlug} topicId={topicId} />;
  else if (view === "watch" && batchId && subjectSlug && contentId)
    body = <WatchView key={`${batchId}:${subjectSlug}:${contentId}`} batchId={batchId} subjectSlug={subjectSlug} topicId={topicId} contentId={contentId} playerOnly />;
  else body = <HomeView />;

  return (
    <AuthGate>
      <div className="flex min-h-screen flex-col">
        <Splash />
        <TelegramPopup />
        <ClassSheet />
        {TOPBAR_VIEWS.has(view) && <AppHeader />}
        {view === "home" && <AdsSection />}
        {body}
        {BOTTOM_VIEWS.has(view) && <BottomNav />}
      </div>
    </AuthGate>
  );
}
