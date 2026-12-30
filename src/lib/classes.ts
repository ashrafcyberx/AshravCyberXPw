"use client";

import { useEffect, useState } from "react";

/** Class / exam choices shown in the "Choose your class" screen. */
export interface ClassOption {
  id: string;
  label: string;
  sub: string;
  group: "School" | "Competitive" | "Other";
  /** lowercase keywords matched against the batch name */
  match: RegExp;
}

export const CLASS_OPTIONS: ClassOption[] = [
  { id: "6", label: "Class 6", sub: "Foundation", group: "School", match: /\bclass\s*6\b|\b6th\b/i },
  { id: "7", label: "Class 7", sub: "Foundation", group: "School", match: /\bclass\s*7\b|\b7th\b/i },
  { id: "8", label: "Class 8", sub: "Foundation", group: "School", match: /\bclass\s*8\b|\b8th\b/i },
  { id: "9", label: "Class 9", sub: "Foundation + School", group: "School", match: /\bclass\s*9\b|\b9th\b/i },
  { id: "10", label: "Class 10", sub: "Boards + Foundation", group: "School", match: /\bclass\s*10\b|\b10th\b/i },
  { id: "11", label: "Class 11", sub: "Science · JEE/NEET base", group: "School", match: /\bclass\s*11\b|\b11th\b/i },
  { id: "12", label: "Class 12", sub: "Boards + Competitive", group: "School", match: /\bclass\s*12\b|\b12th\b/i },
  { id: "jee", label: "JEE", sub: "Main + Advanced", group: "Competitive", match: /\bjee\b|lakshya|arjuna jee|yakeen jee/i },
  { id: "neet", label: "NEET", sub: "Medical entrance", group: "Competitive", match: /\bneet\b|yakeen neet|arjuna neet/i },
  { id: "drop", label: "Dropper", sub: "Repeaters / Droppers", group: "Competitive", match: /dropper|drop\b|repeat/i },
  { id: "foundation", label: "Foundation", sub: "Olympiad · NTSE", group: "Other", match: /foundation|olympiad|ntse/i },
  { id: "gov", label: "Govt Exams", sub: "SSC · Banking · Defence", group: "Other", match: /ssc|bank|railway|rrb|upsc|defence|nda|cds|police|teaching|ctet|gate/i },
];

export const CLASS_KEY = "ac:class";

export function getClassOption(id: string | null | undefined): ClassOption | undefined {
  return CLASS_OPTIONS.find((c) => c.id === id);
}

export function matchesClass(batchName: string, opt?: ClassOption): boolean {
  if (!opt) return true;
  return opt.match.test(batchName);
}

/** Persisted class choice ("all" = nothing selected). */
export function useClassChoice(): [string, (id: string) => void] {
  const [id, setId] = useState("all");
  useEffect(() => {
    try {
      setId(localStorage.getItem(CLASS_KEY) || "all");
    } catch { /* private mode */ }
    const onChange = () => {
      try { setId(localStorage.getItem(CLASS_KEY) || "all"); } catch { /* ignore */ }
    };
    window.addEventListener("ac-class-change", onChange);
    return () => window.removeEventListener("ac-class-change", onChange);
  }, []);
  const set = (next: string) => {
    try { localStorage.setItem(CLASS_KEY, next); } catch { /* ignore */ }
    setId(next);
    window.dispatchEvent(new Event("ac-class-change"));
  };
  return [id, set];
}

/** Enrolled batch ids with a change event so header badges update live. */
export function useEnrolledIds(): string[] {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem("elitestudy:enrollments");
        const parsed = raw ? JSON.parse(raw) : [];
        setIds(Array.isArray(parsed) ? parsed.filter((x: unknown): x is string => typeof x === "string") : []);
      } catch { setIds([]); }
    };
    read();
    window.addEventListener("ac-enroll-change", read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener("ac-enroll-change", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return ids;
}
