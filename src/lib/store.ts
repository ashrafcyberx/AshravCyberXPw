"use client";

import { create } from "zustand";

/**
 * Client-side view router.
 * The whole app is a single-page experience; every "page" of the study
 * flow is a view driven by this store, mirrored to the URL hash so that
 * back/forward and deep links work (#/batch/<id>/subject/<slug>...).
 */

export type ViewName =
  | "home"
  | "batch"
  | "subject"
  | "topic"
  | "watch"
  | "dashboard"
  | "about"
  | "leaderboard"
  | "profile"
  | "pdf"
  | "enrolled"
  | "courses"
  | "live"
  | "developer";

export interface RouteState {
  view: ViewName;
  batchId?: string;
  batchName?: string;
  batchImage?: string;
  subjectSlug?: string;
  subjectName?: string;
  topicId?: string;
  topicName?: string;
  contentId?: string;
  lectureTitle?: string;
  videoId?: string;
  videoType?: string;
  tab?: string;
}

interface AppState extends RouteState {
  navigate: (state: RouteState, opts?: { replace?: boolean }) => void;
  /** Step back in the in-app history; falls back to the logical parent when there is none. */
  back: () => void;
  /** Go to the logical parent screen (watch -> chapter -> subject -> batch -> home) without piling up history. */
  goUp: () => void;
  hydrateFromHash: () => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  classSheetOpen: boolean;
  setClassSheetOpen: (open: boolean) => void;
}

function serialize(state: RouteState): string {
  const parts: string[] = [`#${state.view}`];
  if (state.batchId) parts.push(encodeURIComponent(state.batchId));
  if (state.view === "subject" || state.view === "topic" || state.view === "watch" || state.view === "pdf") {
    if (state.subjectSlug) parts.push(encodeURIComponent(state.subjectSlug));
  }
  if (state.view === "topic" || state.view === "watch") {
    if (state.topicId) parts.push(encodeURIComponent(state.topicId));
  }
  if (state.view === "watch" && state.contentId) {
    parts.push(encodeURIComponent(state.contentId));
  }
  if (state.view === "pdf" && state.contentId) {
    parts.push(encodeURIComponent(state.contentId));
  }
  return parts.join("/");
}

function parseHash(hash: string): RouteState {
  const clean = hash.replace(/^#\/?/, "");
  const parts = clean.split("/").map((p) => decodeURIComponent(p));
  const [view, a, b, c, d] = parts;
  switch (view) {
    case "batch":
      return { view: "batch", batchId: a };
    case "subject":
      return { view: "subject", batchId: a, subjectSlug: b };
    case "topic":
      return { view: "topic", batchId: a, subjectSlug: b, topicId: c };
    case "watch":
      return { view: "watch", batchId: a, subjectSlug: b, topicId: c, contentId: d };
    case "dashboard":
      return { view: "dashboard" };
    case "about":
      return { view: "about" };
    case "leaderboard":
      return { view: "leaderboard" };
    case "profile":
      return { view: "profile" };
    case "pdf":
      return { view: "pdf", batchId: a, subjectSlug: b, contentId: c };
    case "classes":
      return { view: "home" };
    case "courses":
      return { view: "courses" };
    case "enrolled":
      return { view: "enrolled" };
    case "live":
      return { view: "live" };
    case "developer":
      return { view: "developer" };
    default:
      return { view: "home" };
  }
}

/** In-app history mirror: lets us return to an exact earlier screen (with names/ids) instead of guessing. */
let stack: RouteState[] = [];
let pos = 0;

const sameScreen = (a: RouteState, b: RouteState) =>
  a.view === b.view &&
  (a.batchId ?? "") === (b.batchId ?? "") &&
  (a.subjectSlug ?? "") === (b.subjectSlug ?? "") &&
  (a.topicId ?? "") === (b.topicId ?? "");

/** Logical parent of a screen. */
export function parentOf(s: RouteState): RouteState {
  switch (s.view) {
    case "watch":
    case "pdf":
      if (s.batchId && s.subjectSlug && s.topicId) return { view: "topic", batchId: s.batchId, subjectSlug: s.subjectSlug, topicId: s.topicId };
      if (s.batchId && s.subjectSlug) return { view: "subject", batchId: s.batchId, subjectSlug: s.subjectSlug };
      if (s.batchId) return { view: "batch", batchId: s.batchId };
      return { view: "home" };
    case "topic":
      return s.batchId && s.subjectSlug ? { view: "subject", batchId: s.batchId, subjectSlug: s.subjectSlug } : { view: "home" };
    case "subject":
      return s.batchId ? { view: "batch", batchId: s.batchId } : { view: "home" };
    default:
      return { view: "home" };
  }
}


/** Parent screens of `next` that are not directly behind it in history yet (outermost first). */
function missingAncestors(prev: RouteState, next: RouteState): RouteState[] {
  if (next.view !== "watch" && next.view !== "topic" && next.view !== "subject") return [];
  if (prev.view === "watch" && next.view === "watch") return [];
  const chain: RouteState[] = [];
  let cur = parentOf(next);
  while (cur.view !== "home") {
    if (sameScreen(prev, cur)) return chain.reverse();
    chain.push({
      ...cur,
      batchName: next.batchName, batchImage: next.batchImage,
      subjectName: next.subjectName, topicName: next.topicName,
    });
    cur = parentOf(cur);
  }
  return chain.reverse();
}

function currentRoute(get: () => AppState): RouteState {
  const g = get();
  return {
    view: g.view, batchId: g.batchId, batchName: g.batchName, batchImage: g.batchImage,
    subjectSlug: g.subjectSlug, subjectName: g.subjectName, topicId: g.topicId, topicName: g.topicName,
    contentId: g.contentId, lectureTitle: g.lectureTitle, videoId: g.videoId, videoType: g.videoType, tab: g.tab,
  };
}

const EMPTY_ROUTE: RouteState = {
  view: "home", batchId: undefined, batchName: undefined, batchImage: undefined, subjectSlug: undefined, subjectName: undefined,
  topicId: undefined, topicName: undefined, contentId: undefined, lectureTitle: undefined, videoId: undefined, videoType: undefined, tab: undefined,
};

export const useApp = create<AppState>((set, get) => ({
  view: "home",
  navigate: (state, opts) => {
    // Carry names (batch / subject / chapter) forward so headers never go blank.
    const prev = currentRoute(get);
    const next: RouteState = { ...state };
    // A PDF opened from a lecture / chapter keeps that context so "back" knows where it came from.
    if (state.view === "pdf" && !state.batchId) {
      next.batchId = prev.batchId; next.subjectSlug = prev.subjectSlug; next.topicId = prev.topicId;
      next.batchName = prev.batchName; next.subjectName = prev.subjectName; next.topicName = prev.topicName;
    }
    if (state.batchId && state.batchId === prev.batchId) {
      next.batchName ??= prev.batchName;
      next.batchImage ??= prev.batchImage;
    }
    if (state.subjectSlug && state.subjectSlug === prev.subjectSlug) next.subjectName ??= prev.subjectName;
    if (state.topicId && state.topicId === prev.topicId) next.topicName ??= prev.topicName;

    const hash = next.view === "home" ? "" : serialize(next);
    if (typeof window !== "undefined") {
      const url = hash || `${window.location.pathname}${window.location.search}`;
      if (opts?.replace) {
        stack[pos] = next;
        window.history.replaceState({ pos }, "", url);
      } else if (!sameScreen(prev, next) || window.location.hash !== hash) {
        stack = stack.slice(0, pos + 1);
        // Opened deep (e.g. a lecture from "Continue learning")? Lay down the parent screens first,
        // so Back (arrow, swipe or hardware key) always climbs lecture -> chapter -> subject -> batch.
        for (const anc of missingAncestors(prev, next)) {
          stack.push(anc);
          pos = stack.length - 1;
          window.history.pushState({ pos }, "", serialize(anc));
        }
        stack.push(next);
        pos = stack.length - 1;
        window.history.pushState({ pos }, "", url);
      } else {
        stack[pos] = next;
      }
    }
    // Replace (not merge) so no stale ids/names leak in from the previous screen.
    set({ ...EMPTY_ROUTE, ...next });
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  },
  back: () => {
    if (typeof window === "undefined") return;
    if (pos > 0) window.history.back();
    else get().navigate(parentOf(currentRoute(get)), { replace: true });
  },
  goUp: () => {
    if (typeof window === "undefined") return;
    const parent = parentOf(currentRoute(get));
    // If the parent is already in our history, rewind to it exactly; otherwise open it in place.
    for (let j = pos - 1; j >= 0; j--) {
      if (stack[j] && sameScreen(stack[j], parent)) {
        window.history.go(j - pos);
        return;
      }
    }
    get().navigate(parent, { replace: true });
  },
  hydrateFromHash: () => {
    if (typeof window === "undefined") return;
    const st = window.history.state as { pos?: number } | null;
    if (typeof st?.pos === "number") pos = st.pos;
    const known = stack[pos];
    const parsed = parseHash(window.location.hash);
    // Use the remembered full state when it matches the URL; otherwise rebuild from the hash.
    set({ ...EMPTY_ROUTE, ...(known && sameScreen(known, parsed) ? known : parsed) });
  },
  searchQuery: "",
  setSearchQuery: (q) => set({ searchQuery: q }),
  classSheetOpen: false,
  setClassSheetOpen: (open) => set({ classSheetOpen: open }),
}));

/** Initialize hash <-> store sync (call once from the root component). */
export function bindRouter() {
  if (typeof window === "undefined") return () => {};
  const onPop = () => {
    useApp.getState().hydrateFromHash();
  };
  window.addEventListener("popstate", onPop);
  // Entry screen: remember it as position 0 so back() knows when to fall back to the parent.
  const st = window.history.state as { pos?: number } | null;
  pos = typeof st?.pos === "number" ? st.pos : 0;
  if (window.location.hash) {
    useApp.getState().hydrateFromHash();
  }
  const entry = currentRoute(useApp.getState);
  const fresh = typeof st?.pos !== "number";
  const chain = fresh && window.location.hash ? missingAncestors({ view: "home" }, entry) : [];
  if (chain.length) {
    // Page opened straight on a deep screen (reload / shared link): give Back a real trail to follow.
    stack = [{ view: "home" }];
    pos = 0;
    window.history.replaceState({ pos }, "", `${window.location.pathname}${window.location.search}`);
    for (const r of [...chain, entry]) {
      stack.push(r);
      pos = stack.length - 1;
      window.history.pushState({ pos }, "", serialize(r));
    }
  } else {
    stack[pos] = entry;
    window.history.replaceState({ pos }, "");
  }
  return () => window.removeEventListener("popstate", onPop);
}
