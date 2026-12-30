/** Link that makes the browser save the PDF (not just open it). */
export function pdfDownloadHref(url: string, name?: string): string {
  if (!url) return "#";
  if (url.startsWith("/")) return url;
  const q = new URLSearchParams({ url, download: "1" });
  if (name) q.set("name", name);
  return `/api/pdf?${q.toString()}`;
}

/** Link used by the in-app viewer (inline, no download header). */
export function pdfViewHref(url: string): string {
  return url.startsWith("/") ? url : `/api/pdf?url=${encodeURIComponent(url)}`;
}
