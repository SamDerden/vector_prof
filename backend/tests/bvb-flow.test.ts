import assert from "node:assert/strict";
import test from "node:test";

import { adapterKeepsAbsentMeasuresNull, bvbDiagnosticAnswers } from "../lib/bvb/adapter.ts";
import { checkBvbClarifications } from "../lib/bvb/clarifications.ts";
import {
  ENVIRONMENT_KEYS,
  INTEREST_KEYS,
  LEARNING_PROFILE_KEYS,
  type BvbImportDocument,
} from "../lib/bvb/contract.ts";
import { profileReadiness } from "../lib/bvb/store.ts";
import { deriveBvbV31Readiness } from "../lib/bvb/v31.ts";
import { executeGenerate, type GenerateDeps } from "../lib/sofi-generate.ts";

const six = [
  { questionId: "agent_q1_likes", answer: { values: ["tech"] } },
  { questionId: "agent_q2_work_style", answer: "solo" },
  { questionId: "agent_q3_tasks", answer: "analytical" },
  { questionId: "agent_q4_experience", answer: { values: ["none"] } },
  { questionId: "agent_q5_format", answer: "any" },
  { questionId: "agent_q6_constraints", answer: { values: ["no_constraints"] } },
];

test("malformed BvB clarification entries are rejected without throwing", () => {
  for (const answers of [[null], ["q1"], [{ questionId: "q1" }], [42]]) {
    const checked = checkBvbClarifications(answers);
    assert.equal(checked.ok, false);
    if (!checked.ok) {
      assert.equal(checked.status, 422);
      assert.equal(checked.code, "invalid_clarification");
    }
  }
  const missing = checkBvbClarifications(null);
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.code, "clarifications_incomplete");
});

test("six live clarification answers are required and no_constraints stays valid", () => {
  const incomplete = checkBvbClarifications(six.slice(0, 5));
  assert.equal(incomplete.ok, false);
  if (!incomplete.ok) {
    assert.equal(incomplete.code, "clarifications_incomplete");
    assert.deepEqual(incomplete.missingQuestionIds, ["agent_q6_constraints"]);
  }
  const duplicated = checkBvbClarifications([...six, six[1]!]);
  assert.equal(duplicated.ok, false);
  if (!duplicated.ok) assert.equal(duplicated.code, "duplicate_question");
  const completed = checkBvbClarifications(six);
  assert.equal(completed.ok, true);
});

test("readiness stays pending until six answers and does not invent a score", () => {
  const pending = document({ clarification_status: "pending" });
  assert.equal(profileReadiness(pending), "needs_clarification");
  assert.equal(profileReadiness(document({ clarification_status: "completed" })), "ready");
  assert.equal(profileReadiness(document({
    clarification_status: "completed",
    interests: Object.fromEntries(INTEREST_KEYS.map((key) => [key, key === "technology" ? 8 : null])),
  })), "ready_limited");
  assert.equal(profileReadiness(document({
    clarification_status: "completed",
    extraction_status: "failed",
    environments: Object.fromEntries(ENVIRONMENT_KEYS.map((key) => [key, null])),
    interests: Object.fromEntries(INTEREST_KEYS.map((key) => [key, null])),
    learning_profiles: Object.fromEntries(LEARNING_PROFILE_KEYS.map((key) => [key, null])),
  })), "insufficient_data");
  assert.equal(profileReadiness(document({
    clarification_status: "completed",
    student_context: { grade: null, grade_provenance: "unknown", municipality: null },
  })), "needs_grade");
});

function document(overrides: Partial<BvbImportDocument> = {}): BvbImportDocument {
  const base: BvbImportDocument = {
    schema_version: "0.3.1",
    schema_id: "urn:vector:bvb:import:v3.1:2026-11-27",
    source: { system: "bilet_v_budushchee", document_type: "print_to_pdf", sample_or_upload_id: "t", file_name: null, page_count: 1 },
    student_context: { grade: 8, grade_provenance: "confirmed_by_user", municipality: null },
    assessment_type: "Мои интересы",
    extraction_status: "parsed",
    environments: Object.fromEntries(ENVIRONMENT_KEYS.map((key) => [key, key === "safety" ? 7.5 : 5])),
    learning_profiles: Object.fromEntries(LEARNING_PROFILE_KEYS.map((key) => [key, 6])),
    interests: Object.fromEntries(INTEREST_KEYS.map((key) => [key, key === "technology" ? 9 : 4])),
    recommended_environments: ["safety"],
    environment_recommendation_status: "recommended",
    profile_recommendation_status: "undifferentiated",
    ugsn_recommendations: [{ code: "09.00.00", name: "Информатика", similarity: 0.8, occupation_examples: [] }],
    additional_education_recommendations: [],
    interest_descriptions: [],
    riasec: null,
    student_skill_levels: null,
    academic_performance_and_abilities: null,
    profile_readiness: "needs_clarification",
    clarification_status: "pending",
    clarification_answers: [],
    missing_fields: ["riasec", "student_skill_levels", "academic_performance_and_abilities"],
    review_notes: [],
    extraction_notes: [],
  };
  const merged = { ...base, ...overrides };
  return { ...merged, profile_readiness: deriveBvbV31Readiness(merged) };
}

test("the Sofi adapter does not invent RIASEC, skills or academic performance", () => {
  const source = document({
    environments: Object.fromEntries(ENVIRONMENT_KEYS.map((key) => [key, key === "safety" ? 7.5 : null])),
    learning_profiles: Object.fromEntries(LEARNING_PROFILE_KEYS.map((key) => [key, null])),
    interests: Object.fromEntries(INTEREST_KEYS.map((key) => [key, null])),
  });
  const answers = bvbDiagnosticAnswers(source);
  assert.equal(adapterKeepsAbsentMeasuresNull(source), true);
  assert.equal(answers.some((item) => item.questionId === "bvb_environment_safety" && item.answer === 7.5), true);
  assert.equal(answers.some((item) => item.questionId === "bvb_environment_agrarian"), false);
  assert.equal(answers.every((item) => item.questionnaire === "bvb_import"), true);
});

function rows(list: Array<Record<string, unknown>>) {
  return { rowCount: list.length, rows: list };
}

test("generation is refused until the six BvB clarifications are complete", async () => {
  let pipelineCalls = 0;
  const deps: GenerateDeps = {
    query: async (sql) => {
      if (sql.includes("FROM diagnostics")) return rows([]);
      if (sql.includes("FROM bvb_imports")) {
        return rows([{ id: "11111111-1111-4111-8111-111111111111", clarification_status: "pending", extraction_status: "parsed", profile: document() }]);
      }
      if (sql.includes("bvb_import_clarification_answers")) return rows([]);
      throw new Error(`Unexpected SQL: ${sql}`);
    },
    connect: async () => { throw new Error("no connection"); },
    pipeline: async () => {
      pipelineCalls += 1;
      throw new Error("pipeline must not run");
    },
  };
  const outcome = await executeGenerate({ sessionId: "22222222-2222-4222-8222-222222222222", body: { importId: "11111111-1111-4111-8111-111111111111" }, deps });
  assert.equal(outcome.ok, false);
  if (!outcome.ok) {
    assert.equal(outcome.status, 409);
    assert.equal((outcome.details as { code?: string }).code, "clarifications_incomplete");
  }
  assert.equal(pipelineCalls, 0);
});

test("a completed BvB import reaches the pipeline without replacing a questionnaire diagnostic", async () => {
  const seen: string[] = [];
  const deps: GenerateDeps = {
    query: async (sql) => {
      seen.push(sql);
      if (sql.includes("FROM diagnostics")) return rows([]);
      if (sql.includes("FROM bvb_imports")) {
        return rows([{
          id: "11111111-1111-4111-8111-111111111111",
          clarification_status: "completed",
          extraction_status: "parsed",
          profile: document(),
          updated_at: "2026-11-30T00:00:00.000Z",
        }]);
      }
      if (sql.includes("bvb_import_clarification_answers")) {
        return rows([{ answers: six }]);
      }
      if (sql.includes("FROM profiles")) return rows([{ school_grade: 8, municipality: "Екатеринбург" }]);
      if (sql.includes("FROM professions")) return rows([{ id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", title: "Инженер", graph_profession_id: "prof_004" }]);
      throw new Error(`Unexpected SQL: ${sql}`);
    },
    connect: async () => { throw new Error("no connection"); },
    pipeline: async ({ prepared }) => {
      assert.equal(prepared.normalizedAnswers.some((item) => item.questionId === "bvb_environment_safety" && item.original === 7.5), true);
      throw new Error("stop-before-model");
    },
  };
  const outcome = await executeGenerate({ sessionId: "22222222-2222-4222-8222-222222222222", body: { importId: "11111111-1111-4111-8111-111111111111" }, deps });
  assert.equal(outcome.ok, false);
  if (!outcome.ok) assert.equal(outcome.status, 502);
  assert.equal(seen.some((sql) => sql.includes("INSERT INTO diagnostics")), false);
  assert.equal(seen.some((sql) => sql.includes("INSERT INTO clarifications")), false);
});

 test("explicit import never reads a questionnaire or falls back to another attempt", async () => {
  const calls: unknown[][] = [];
  const deps: GenerateDeps = {
    query: async (sql, params = []) => { calls.push([sql, params]); return rows([]); },
    connect: async () => { throw new Error("not called"); },
    pipeline: async () => { throw new Error("not called"); },
  };
  const id = "11111111-1111-4111-8111-111111111111";
  const sessionId = "22222222-2222-4222-8222-222222222222";
  const missing = await executeGenerate({ sessionId, body: { importId: id }, deps });
  assert.equal(missing.ok, false);
  if (!missing.ok) assert.equal(missing.status, 404);
  assert.equal(calls.length, 1);
  assert.match(String(calls[0]?.[0]), /WHERE session_id = \$1 AND id = \$2/);
  assert.deepEqual(calls[0]?.[1], [sessionId, id]);
  const mixed = await executeGenerate({ sessionId, body: { importId: id, diagnosticId: id }, deps });
  assert.equal(mixed.ok, false);
  if (!mixed.ok) assert.equal(mixed.status, 422);
  assert.equal(calls.length, 1);
});
