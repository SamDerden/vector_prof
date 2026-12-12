import { publicWebsite } from "./opportunity-catalog";

export function primaryActivityWebsite(source: unknown): string | undefined {
  if (typeof source !== "string") return;
  const website = publicWebsite(source);
  if (!website?.startsWith("https://")) return;
  const url = new URL(website);
  // The provider page returned HTTP 503 on 2026-12-12. Preserve existing
  // selections and restore the link only after the organizer page is verified.
  if (url.hostname === "irs.academy" && url.pathname.replace(/\/$/, "") === "/kurs_po_detskomu_bloggingu") return;
  return website;
}
