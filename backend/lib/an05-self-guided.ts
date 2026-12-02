import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

import type { SelfGuidedStep } from "./self-guided-steps.ts";

export type An05SelfGuidedStep = SelfGuidedStep & {
  publication_allowed: boolean;
  review_status: string | null;
  age_min_grade: number | null;
  age_max_grade: number | null;
};

const ZIP_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../docs/source/an05/an05-v16-candidate.zip");
const LOCAL_HEADER = 0x04034b50;

function readZipFile(zip: Buffer, fileName: string): Buffer | null {
  let offset = 0;
  while (offset + 30 <= zip.byteLength) {
    if (zip.readUInt32LE(offset) !== LOCAL_HEADER) break;
    const flags = zip.readUInt16LE(offset + 6);
    const method = zip.readUInt16LE(offset + 8);
    const compressedSize = zip.readUInt32LE(offset + 18);
    const nameLength = zip.readUInt16LE(offset + 26);
    const extraLength = zip.readUInt16LE(offset + 28);
    if (flags & 0x8) break;
    const nameStart = offset + 30;
    const name = zip.subarray(nameStart, nameStart + nameLength).toString("utf8");
    const dataStart = nameStart + nameLength + extraLength;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > zip.byteLength) break;
    if (name === fileName || name.endsWith(`/${fileName}`)) {
      const payload = zip.subarray(dataStart, dataEnd);
      if (method === 0) return Buffer.from(payload);
      if (method === 8) return inflateRawSync(payload);
      return null;
    }
    offset = dataEnd;
  }
  return null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function grade(value: unknown): number | null {
  return typeof value === "number" && Number.isInteger(value) ? value : null;
}

function loadAn05Steps(): Map<string, An05SelfGuidedStep> {
  const byId = new Map<string, An05SelfGuidedStep>();
  if (!existsSync(ZIP_PATH)) return byId;
  const json = readZipFile(readFileSync(ZIP_PATH), "navigator.json");
  if (!json) return byId;
  const parsed = JSON.parse(json.toString("utf8")) as { self_guided_steps?: unknown };
  const steps = Array.isArray(parsed.self_guided_steps) ? parsed.self_guided_steps : [];
  for (const item of steps) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const row = item as Record<string, unknown>;
    const stepId = text(row.step_id)?.toLowerCase();
    const title = text(row.title);
    const grade58 = text(row.grade_5_8_task);
    const grade911 = text(row.grade_9_11_task);
    if (!stepId || !title || !grade58 || !grade911) continue;
    byId.set(stepId, {
      step_id: stepId,
      title,
      profession_id: text(row.profession_id) ?? "",
      profession_name: text(row.profession_name) ?? "",
      grade_5_8_task: grade58,
      grade_9_11_task: grade911,
      result_artifact: text(row.result_artifact) ?? "",
      materials: text(row.materials) ?? "",
      safety_rule: text(row.safety_rule) ?? "",
      content_origin: text(row.content_origin) ?? "",
      verified_educational_resource_url: text(row.verified_educational_resource_url),
      related_existing_trial_id: text(row.related_existing_trial_id),
      existing_trial_connection: text(row.existing_trial_connection) ?? "",
      publication_allowed: row.publication_allowed === true,
      review_status: text(row.review_status),
      age_min_grade: grade(row.age_min_grade),
      age_max_grade: grade(row.age_max_grade),
    });
  }
  return byId;
}

let cached: Map<string, An05SelfGuidedStep> | null = null;

export function an05SelfGuidedCatalog(): Map<string, An05SelfGuidedStep> {
  if (!cached) cached = loadAn05Steps();
  return cached;
}

export function findAn05SelfGuidedStep(stepId: string): An05SelfGuidedStep | null {
  return an05SelfGuidedCatalog().get(stepId.toLowerCase()) ?? null;
}
