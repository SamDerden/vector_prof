import { mapEducationRoute, professionKeySchema } from "./education-route.ts";
import { loadRuntimeCatalog } from "./runtime-catalog.ts";
import { findSelfGuidedStep } from "./self-guided-steps.ts";
import { z } from "zod";

export type UnifiedRouteItem = {
  key: string;
  kind: "program" | "trial" | "step" | "unknown";
  id: string;
  sources: { professionKey: string; savedId: string; version: number }[];
};

export const READ_UNIFIED_ROUTE_SQL = `SELECT id, profession_key, completed, saved_ids, version, updated_at
FROM education_routes
WHERE session_id = $1
ORDER BY profession_key`;

function identity(savedId: string): Pick<UnifiedRouteItem, "key" | "kind" | "id"> {
  const raw = savedId.toLowerCase();
  if (raw.startsWith("program:") || /^prog_\d{3,4}$/.test(raw)) {
    const id = raw.replace(/^program:/, "");
    return {key: `program:${id}`, kind:"program", id};
  }
  if (/^trial_\d{3,4}$/.test(raw)) return {key:`trial:${raw}`,kind:"trial",id:raw};
  if (/^step_/.test(raw)) return {key:`step:${raw}`,kind:"step",id:raw};
  // Legacy bare UUIDs have no stored type. Do not invent a type or merge
  // them with typed IDs without a catalog identity check.
  return {key:`unknown:${raw}`,kind:"unknown",id:raw};
}

export function projectUnifiedRoute(rows: Record<string, unknown>[]): UnifiedRouteItem[] {
  const items = new Map<string, UnifiedRouteItem>();
  for (const row of rows) {
    const route = mapEducationRoute(row);
    if (!route) throw new Error("Invalid stored education route");
    for (const savedId of route.saved) {
      const item = identity(savedId);
      const current = items.get(item.key) ?? {...item,sources:[]};
      if (!current.sources.some(source => source.professionKey === route.professionKey && source.savedId === savedId)) {
        current.sources.push({professionKey:route.professionKey,savedId,version:route.version});
      }
      items.set(item.key,current);
    }
  }
  return [...items.values()];
}

export async function readUnifiedRoute(query: (sql:string,params:unknown[])=>Promise<{rows:Record<string,unknown>[]}>, sessionId: string) {
  const rows = await query(READ_UNIFIED_ROUTE_SQL,[sessionId]);
  return projectUnifiedRoute(rows.rows);
}

/** Titles come from the approved catalog, not the current recommendation snapshot.
 * Unknown, unpublished and age-restricted records remain removable without exposing content.
 */
export function decorateUnifiedRoute(items: UnifiedRouteItem[], grade: number | null, catalog = loadRuntimeCatalog().catalog) {
  return items.map(item => {
    let title: string | null = null;
    if (grade !== null && Number.isInteger(grade) && grade >= 6 && grade <= 11) {
      if (item.kind === "program") {
        const program = catalog.education_programs.find(p => p.program_id === item.id);
        if (program && (grade >= 9 || program.level === "дополнительное образование")) title = program.name;
      } else if (item.kind === "trial") {
        const trial = catalog.trials.find(t => t.trial_id === item.id);
        if (trial && trial.availability_status !== "прошло") title = trial.title;
      } else if (item.kind === "step") {
        title = findSelfGuidedStep(item.id)?.title ?? null;
      }
    }
    return {...item,title};
  });
}

export const removeUnifiedItemSchema = z.object({
  key: z.string().regex(/^(?:program|trial|step|unknown):[a-z0-9_-]{1,80}$/),
  sources: z.array(z.object({
    professionKey: professionKeySchema,
    savedId: z.string().min(1).max(100),
    version: z.number().int().positive(),
  }).strict()).min(1).max(320).refine(sources => new Set(sources.map(s => JSON.stringify([s.professionKey,s.savedId]))).size === sources.length),
}).strict();

/** Lock the existing session rows in deterministic order, compare EVERY source
 * and its version, then remove all matching aliases in one atomic statement.
 * A stale per-profession PUT will subsequently fail its existing version check.
 * A concurrent insert of a new source may be ordered after this removal.
 */
export const REMOVE_UNIFIED_ITEM_SQL = `WITH locked AS MATERIALIZED (
  SELECT id, profession_key, saved_ids, version FROM education_routes
  WHERE session_id = $1 ORDER BY profession_key FOR UPDATE
), actual AS (
  SELECT l.profession_key, s.saved_id, l.version
  FROM locked l CROSS JOIN LATERAL unnest(l.saved_ids) AS s(saved_id)
  WHERE CASE
    WHEN lower(s.saved_id) ~ '^prog_[0-9]{3,4}$' THEN 'program:' || lower(s.saved_id)
    WHEN lower(s.saved_id) LIKE 'program:%' THEN lower(s.saved_id)
    WHEN lower(s.saved_id) ~ '^trial_[0-9]{3,4}$' THEN 'trial:' || lower(s.saved_id)
    WHEN lower(s.saved_id) LIKE 'step_%' THEN 'step:' || lower(s.saved_id)
    ELSE 'unknown:' || lower(s.saved_id)
  END = $2
), expected AS (
  SELECT "professionKey" AS profession_key, "savedId" AS saved_id, version
  FROM jsonb_to_recordset($3::jsonb) AS e("professionKey" text,"savedId" text,version int)
), difference AS (
  (SELECT * FROM actual EXCEPT SELECT * FROM expected)
  UNION ALL
  (SELECT * FROM expected EXCEPT SELECT * FROM actual)
), updated AS (
  UPDATE education_routes r SET
    saved_ids = ARRAY(SELECT s.saved_id FROM unnest(l.saved_ids) WITH ORDINALITY AS s(saved_id,ord)
      WHERE NOT EXISTS (SELECT 1 FROM actual a WHERE a.profession_key=l.profession_key AND a.saved_id=s.saved_id)
      ORDER BY s.ord),
    version = r.version + 1, updated_at = now()
  FROM locked l
  WHERE r.id=l.id AND EXISTS (SELECT 1 FROM actual a WHERE a.profession_key=l.profession_key)
    AND NOT EXISTS (SELECT 1 FROM difference)
  RETURNING r.id
)
SELECT COUNT(*)::int AS changed FROM updated`;

export async function removeUnifiedItem(query: (sql:string,params:unknown[])=>Promise<{rows:Record<string,unknown>[]}>, sessionId: string, input: z.infer<typeof removeUnifiedItemSchema>): Promise<boolean> {
  const result = await query(REMOVE_UNIFIED_ITEM_SQL,[sessionId,input.key,JSON.stringify(input.sources)]);
  return Number(result.rows[0]?.changed ?? 0) > 0;
}
