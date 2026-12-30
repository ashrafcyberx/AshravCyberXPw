# Ashraf CyberX edition — what changed

UI + player ideas taken from `ashrafcyberx-tb` (Target Board), data stays PW (Physics Wallah).

- Branding: `src/lib/branding.ts` (name, Telegram https://t.me/Ashraf_CyberX, logo). Logo files: `public/ashraf-logo.jpg`, favicons regenerated.
- Theme: yellow TB look on Home / Classes / My Batches / Live / Batch / Subject / Chapter; dark on Player / PDF / Leaderboard (`globals.css`, `ac-*` classes).
- New UI (`src/components/ashraf/`): top bar with class-picker pill, mobile bottom nav, Home, Choose-your-class, My Batches, Live view, Batch page, Subject/Chapter pages.
- Enroll → Live section unlocks: Live now / Scheduled / Ended today / Ended yesterday (`/api/batches/[batchId]/live`).
- Player: `ashraf-player.tsx` (TB player UI: branded loader, double-tap seek, settings sheet, rotate, PiP) plays PW streams directly. Backup player popup (PW embed) appears ONLY when this player fails.
- Removed old Elite Study header/home/batch/subject/topic/native-player files.


## v2 — Physics Wallah theme + new Home + pro player

- **Theme**: PW indigo (#5A4BDA) + yellow accent (`theme-pw` in `globals.css`), indigo gradient top bar. Dark kept only for player / PDF / rank.
- **Header**: class pill now reads *Physics Wallah* (like "Target Board" in TB). Tapping it opens the **class picker sheet inside the page** (`class-sheet.tsx`) — no separate Classes page any more.
- **Bottom nav**: Home · My Course · All Courses · Live · Developer (the old "Classes" tab is now **All Courses**, `courses-view.tsx`).
- **Home** (`home-view.tsx`): auto-sliding banner carousel (4 banners in `HOME_BANNERS`, `branding.ts`), search, quick tiles, *Continue learning* (enrolled), class chips + class batches, auto-sliding *Latest Batches*, Telegram strip.
- **Enroll → My Course** opens straight away (Home, All Courses and batch page).
- **Shared catalog** (`lib/catalog.ts`): one `/api/batches` request reused by every screen.
- **Player** (`ashraf-player.tsx`): settings sheet is a portal (fixes the sheet/playlist overlap), resume where you stopped, speed + volume remembered, press-and-hold = 2x, double-tap ±10s, seek preview time, quality sorted high→low, up-next autoplay with countdown, keyboard shortcuts.
- **Watch page** (`player-view.tsx`): Prev / Mark as complete / Next, "Class X of N", per-batch completed ticks + progress, notes, auto-scrolling playlist.


## v3 — opening screen, light/dark theme, clean watch page, PDF download

- **Opening screen** (`components/ashraf/splash.tsx`): Target Board style, written "PHYSICS WALLAH" + "By Ashraf CyberX", turning gradient logo ring, Learn / Live Class / Notes / DPP / Topper tiles, wave + progress bar. Tap to skip. Follows dark/light.
- **Theme switch** (`lib/theme.ts`, `components/ashraf/theme-toggle.tsx`): sun/moon button in the top bar (mobile + desktop) and on the watch page. Choice is remembered; first visit follows the phone setting. Applies to Home, My Course, All Courses, Live, Batch pages and the watch page. PDF viewer / leaderboard stay dark.
- **Watch page** (`study-bison/player-view.tsx`): class info card (title, chapter, Class X of N, chips that scroll instead of wrapping), Previous/Next side by side, Mark as complete + Save below (no more cut-off "Mark as…"), themed Notes & DPPs and playlist.
- **PDF download**: every note/DPP row has a Download button; the PDF viewer Download button now saves the file with the class name. `/api/pdf?url=…&download=1&name=…` (`app/api/pdf/route.ts`, helper `lib/pdf.ts`).
- **Playlist order**: API sends newest lecture first, so "Class 1" was Lec 4 and Next went backwards. When all titles carry a number ("Motion In Plane 3: …") the list is sorted 1 → N.


## v4 — Videos | Notes tabs, better Previous / Next

- Watch page: one panel under the class info with two tabs, **Videos (n)** and **Notes & DPP (n)** (`StudyPanel` in `study-bison/player-view.tsx`). On desktop it sits in the right column.
- Notes tab: each PDF is its own card with the full title (no `.pdf`, no cut-off) and two buttons, **Read** and **Download**.
- Videos tab: thumbnail + up to 3 lines of title, "Now playing" / "Completed" / "Class n"; the wrong-looking lock badge and number column are gone, so titles get more width.
- Previous / Next: equal two-line buttons ("Previous – Class 6", "Next – Class 8"), then Mark as complete + Save below.


## v5 — home banners, PDF viewer, one-time player tip

- **Home banners** (`ashraf/home-view.tsx`, new `app/api/img/route.ts`): banners are now loaded through our own server first (ImgBB is blocked on some networks, which left the slides empty), then directly as a backup. A slide that cannot load is removed instead of leaving a blank space; if none load, a branded Physics Wallah banner is shown.
- **PDF viewer** (`study-bison/pdf-viewer.tsx`, rewritten): page always fits the screen width (no more giant zoomed page), re-fits on rotate/fullscreen, `-` / `Fit` / `+` zoom, swipe left/right or arrow buttons to change page, page counter in the top bar, big Download button, sharper canvas with a memory cap.
- **Player tip** (`ashraf/ashraf-player.tsx`): the "Tip: double-tap…" line is removed from Player settings. A small "Player tips" popup now appears the first time the class goes landscape/fullscreen and never again (`ac:tip-seen`); it closes on tap or after 7 s.


## v6 — reliable back / close navigation, professional Developer page

- **Navigation** (`lib/store.ts`): in-app history is now tracked. Added `goUp()` (Watch → Chapter → Subject → Batch → Home, rewinds to the exact earlier screen instead of pushing a new one) and `back()` with a safe fallback to the parent screen. Previous/Next/playlist inside the player now *replace* the entry, so back/close always returns to the chapter. Stale ids/names no longer leak between screens; PDF deep-link hash fixed.
- **Back buttons**: Subject, Chapter, Batch, Watch ("Back to chapter") and PDF use the same logic.
- **Developer page** (`ashraf/developer-view.tsx`): redesigned in a professional profile style (hero, expertise, tech stack, principles, contact links).


## v5 — UI polish + local icons

- **Local icons** (`public/icons/lecture.png`, `notes.png`, `link.png`): subject folders no longer use the yellow folder; icon is picked by name in `folderIcon()` (`components/ashraf/ui.tsx`).
- **FolderRow**: rounded gradient icon tile, lecture-count pill, chevron button; chapter rows show Lectures / Notes / DPP chips with icons (`MetaChip`).
- **Notes & DPP rows, Tests, Updates cards** use the same icon tile.
- **Segmented tabs**: soft pill with gradient active state (no heavy black border).
- **Skeletons**: shimmer instead of plain pulse. **Empty states**: icon tile + hint. **Toast**: pop animation.
- **Batch card / Batch page**: image gradient overlay, glass badges, gradient Enroll button, pill chips.
- **Global**: softer card shadow + hover border, focus-visible ring, card entrance animation (respects reduced-motion). All in `globals.css` (v5 block).

## v6 — full icon pack (public/icons)

- Subject icons by name (`folderIcon()` in `ui.tsx`): Physics, Chemistry, Biology, English, Computer, Sport, Physical Education, Maths (red book), Hindi/Social (open book), Notices (megaphone); fallback = lecture icon.
- Folder rows use a wide light tile so word-mark art stays readable (also in dark theme).
- LIVE pill image on Live sections, "Live section unlocked" chip and Home "Live Class" tile; Home tiles use red book / open book.
- Chapter chips: Lectures = teacher, Notes = red book, DPP = writing hand. Notes tab rows use red book, DPP rows use writing hand.
- Updates use the megaphone; empty states use icons.

## v7 — more icons

- Maths uses `math.png`. Generic/unknown folders use the blue `folder.png` (lecture icon only for lecture/video names).
- Notes (tab rows, chapter chips, notes/pdf/download folders) use `folder-download.png`; DPP keeps the writing-hand icon.


## v7 — lamp dock nav, subject icons, pro Live page, video-link fix

- **Bottom nav** (`ashraf/chrome.tsx`, `.ac-dock*` in globals.css): floating dark pill; a lamp bar + light beam slides to the active tab (style of the reference video).
- **Home**: Leaderboard tile removed (3 quick tiles now); new *Explore subjects* strip with icon cards (tap = search batches); section titles with accent bar.
- **Subject icons**: `public/icons/subjects/*.png` cut from the user's icon sheets; `folderIcon()` in `ashraf/ui.tsx` now maps Physics/Chemistry/Maths/Biology/English/History/Geography/Computer/PE/Art/Music/Science etc. to them.
- **Live page**: gradient hero with Live / Upcoming / Today / Yesterday counters, big thumbnail class cards, red ring + Join button for live classes.
- **Video fix**: schedule route fills a missing stream URL from the LearnX mirror; backup player gets "Open in new tab" after 9s.


## v8 — live class playback
- Live page classes now carry their own stream url (live route -> live card -> watch page), used when the lecture endpoint has no video url.


## v9 — user icon art everywhere, batch cards, subject banners, new splash
- Re-cut all supplied art into public/icons (physics, chemistry, biology, english, math, computer, sport, pe, folder, folder-download, folder-image) and public/covers (physics/chemistry/biology circle art).
- folderIcon() prefers these; wordmark art gets wide tiles; extra folder-image icon.
- Home "Explore subjects" cards use the wordmark art; Subject page has a banner with cover art.
- Batch card redesigned (enrolled badge, language/date strip, arrow CTA).
- Splash redesigned: gradient stage, orbiting subject cards, logo ring, live 

## v9 — user icon art everywhere, batch cards, subject banners, new splash
- Re-cut all supplied art into public/icons (physics, chemistry, biology, english, math, computer, sport, pe, folder, folder-download, folder-image) and public/covers (physics/chemistry/biology circle art).
- folderIcon() prefers these; wordmark art gets wide tiles; extra folder-image icon.
- Home "Explore subjects" cards use the wordmark art; Subject page has a banner with cover art.
- Batch card redesigned (enrolled badge, language/date strip, arrow CTA).
- Splash redesigned: gradient stage, orbiting subject cards, logo ring, live % progress.


## v10 — video playback hardening
- Retry now truly re-resolves the stream (client cache + server cache bypassed with ?fresh=1); failures are never cached (client) / only 8s (server).
- Schedule route infers urlType from the link when upstream omits it (was treating PW links as YouTube -> "No stream URL").
- HLS probe runs all qualities x signer hosts in parallel (8s cap); folder id parsed from any CDN path; a uuid id is tried as folder when no url exists; maxDuration=30 on the stream route.
- /api/streams/<id>?debug=1&fresh=1 shows which upstream step failed (linked as "Technical details" on the error panel).
- Player error panel redesigned; Backup player opens only on tap, with a note that not every batch exists on the backup server.


## v11
- Chapter lecture list now carries each lecture's own video url (contents route: videoUrl, urlType inferred); remembered when the chapter or watch playlist loads and used by the watch page when the lecture-detail endpoint has no url ("link publish nahi hua" case).
- Player error panel is compact (icon, text, Retry + Backup side by side) so it is never clipped in the 16:9 player.


## v12
- Opening splash shortened to 1.6s (350ms fade); still tap-to-skip.


## v13 — "Video server (signer) se connect nahi ho paya"
- vercel.json: functions run in Mumbai (bom1) so Indian video relays are reached from an Indian IP.
- Signer calls: every host is tried with the guest token AND without it (some relays reject a junk token); added proxy.streamvideo.co.in as a third host.
- Guest token: sources raced in parallel (4s), a failed fetch is remembered for 60s (was re-waiting ~8s on every request).
- Error panel shows a short "Code:" line (per-host status + token state) so a screenshot says exactly what failed.


## v14
- DRM-protected lectures (cloudfront /drm/ path without a signature) are detected immediately and show a clear message instead of "signer connect nahi ho paya"; no pointless relay probing.
