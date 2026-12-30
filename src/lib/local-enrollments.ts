// Enrollments are stored in this browser (no account needed).
const KEY = "elitestudy:enrollments";

export function getLocalEnrolledBatchIds(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function save(ids: Set<string>) {
  localStorage.setItem(KEY, JSON.stringify([...ids]));
  window.dispatchEvent(new Event("ac-enroll-change"));
}

export function enrollLocally(batchId: string) {
  const ids = new Set(getLocalEnrolledBatchIds());
  ids.add(batchId);
  save(ids);
}

export function unenrollLocally(batchId: string) {
  const ids = new Set(getLocalEnrolledBatchIds());
  ids.delete(batchId);
  save(ids);
}

export function isEnrolledLocally(batchId: string): boolean {
  return getLocalEnrolledBatchIds().includes(batchId);
}
