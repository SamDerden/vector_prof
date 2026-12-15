import assert from "node:assert/strict";
import test from "node:test";
import { buildFallbackResponse, type FallbackOptions } from "../lib/ai/fallback.ts";

const dossier: FallbackOptions["dossier"] = {
  student: { tier: "9-11", grade: 10, in_region: true },
  answers: ["Информатика", "Математика", "Проекты"].map((answer, index) => ({
    ref: `A${index+1}`, source: "bilet", question: "Чем ты интересуешься?",
    questionId: `interest_${index+1}`, questionnaire: "Проверочная анкета", selected: [answer],
  })),
  constraints: {},
  emptyShare: 0,
  warnings: [],
};
const ctx: FallbackOptions["ctx"] = {
  tier: "9-11",
  dossierRefs: new Set(["A1","A2","A3"]),
  answersMap: {},
  candidatesMap: {},
  industriesMap: {},
  industryIds: new Set(),
  retrievedIndustryIds: new Set(),
  retrievalScores: {},
  emptyShare: 0,
  coverageGap: true,
  inRegion: true,
  catalogVersion: "test",
};
const retrieval: FallbackOptions["retrieval"] = {
  professionIds: [], industryIds: [], evidence: {},
  professionScores: {}, professionRawScores: {}, professionSources: {}, industryScores: {},
  coverageGap: true, uncoveredAnswerRefs: [],
  mode: "lexical", warnings: [],
};
test("retrieval infrastructure failure is not reported as no matching professions", async () => {
 const result = await buildFallbackResponse({
   dossier,
   ctx,
   retrieval: {...retrieval, warnings: ["retrieval_failed"]},
 });
 assert.equal(result.status,"fallback");
 assert.deepEqual(result.hypotheses,[]);
 assert.equal(result.generation.mode,"retrieval_only");
 assert.ok(result.warnings.includes("retrieval_unavailable"));
 assert.match(result.summary,/техническ|временно/i);
});
test("genuine empty retrieval without infrastructure failure retains no_match", async () => {
 const result = await buildFallbackResponse({
   dossier,
   ctx,
   retrieval,
 });
 assert.equal(result.status,"no_match");
 assert.ok(!result.warnings.includes("retrieval_unavailable"));
});
