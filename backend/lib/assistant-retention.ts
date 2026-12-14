// A missing/invalid policy never authorizes retaining or deleting data.
export function readAssistantRetentionDays(raw: string | undefined): number | null {
  if (!raw || !/^\d{1,3}$/.test(raw)) return null;
  const days = Number(raw);
  return Number.isInteger(days) && days >= 1 && days <= 365 ? days : null;
}
type CleanupQuery = (sql: string, args: unknown[]) => Promise<{rowCount: number | null}>;
export async function purgeExpiredAssistantMessages(query: CleanupQuery, days: number) {
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new Error("invalid assistant retention");
  // Transaction-scoped lock prevents concurrent workers from competing for cleanup.
  // Never delete accounts, diagnostics, routes, or messages within the agreed window.
  const result = await query(`WITH cleanup_lock AS MATERIALIZED
    (SELECT pg_try_advisory_xact_lock(714113,2) AS acquired)
    DELETE FROM assistant_messages AS m USING cleanup_lock AS l
    WHERE l.acquired AND m.created_at <= now()-($1::int*interval '1 day')`, [days]);
  return result.rowCount ?? 0;
}
export function startAssistantRetentionCleanup(query: CleanupQuery, raw: string | undefined) {
  const days = readAssistantRetentionDays(raw);
  if (days === null) return async () => {};
  let active: Promise<void> | null = null;
  function tick() {
    if (active) return;
    active = purgeExpiredAssistantMessages(query, days!)
      .then(deleted => { console.info("[assistant retention] cleanup", {days, deleted}); })
      .catch(() => { console.error("[assistant retention] cleanup failed"); })
      .finally(() => { active = null; });
  }
  tick();
  const timer = setInterval(tick, 60 * 60 * 1000);
  timer.unref();
  return async () => { clearInterval(timer); await active; };
}
