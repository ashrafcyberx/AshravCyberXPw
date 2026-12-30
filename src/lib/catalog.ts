"use client";

import { useEffect, useState } from "react";
import type { CatalogBatch } from "@/components/ashraf/batch-card";

/**
 * One shared catalog fetch for the whole app (Home, All Courses, My Course,
 * Live and the class picker all read the same list — no repeated requests).
 */
let cache: CatalogBatch[] | null = null;
let inflight: Promise<CatalogBatch[]> | null = null;
let lastError = "";

export function loadCatalog(force = false): Promise<CatalogBatch[]> {
  if (cache && !force) return Promise.resolve(cache);
  if (inflight && !force) return inflight;
  inflight = fetch("/api/batches")
    .then((r) => r.json())
    .then((d: { success?: boolean; batches?: CatalogBatch[]; error?: string }) => {
      if (d.success && Array.isArray(d.batches)) {
        cache = d.batches;
        lastError = "";
        return cache;
      }
      lastError = d.error ?? "Batches load nahi ho paye";
      return cache ?? [];
    })
    .catch(() => {
      lastError = "Server se connect nahi ho paya";
      return cache ?? [];
    })
    .finally(() => { inflight = null; });
  return inflight;
}

export function useCatalog(): { batches: CatalogBatch[]; loading: boolean; error: string; reload: () => void } {
  const [batches, setBatches] = useState<CatalogBatch[]>(cache ?? []);
  const [loading, setLoading] = useState(!cache);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!cache || tick > 0) setLoading(true);
    loadCatalog(tick > 0).then((b) => {
      if (!alive) return;
      setBatches(b);
      setError(b.length === 0 ? lastError : "");
      setLoading(false);
    });
    return () => { alive = false; };
  }, [tick]);
  return { batches, loading, error, reload: () => setTick((t) => t + 1) };
}

/** Newest batches first (by start date). */
export function newestFirst(list: CatalogBatch[]): CatalogBatch[] {
  return [...list].sort((a, b) => (Date.parse(b.startDate ?? "") || 0) - (Date.parse(a.startDate ?? "") || 0));
}
