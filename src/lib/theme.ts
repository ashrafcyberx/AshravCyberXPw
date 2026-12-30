"use client";

import { create } from "zustand";

export type ThemeMode = "light" | "dark";

export const THEME_KEY = "ac:theme";

/** Saved choice, else the phone's own light/dark setting. */
export function readThemeChoice(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* private mode */ }
  try {
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  } catch { /* ignore */ }
  return "light";
}

interface ThemeState {
  mode: ThemeMode;
  hydrate: () => void;
  setMode: (m: ThemeMode) => void;
  toggle: () => void;
}

export const useTheme = create<ThemeState>((set, get) => ({
  mode: "light",
  hydrate: () => set({ mode: readThemeChoice() }),
  setMode: (mode) => {
    try { localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ }
    set({ mode });
  },
  toggle: () => get().setMode(get().mode === "light" ? "dark" : "light"),
}));
