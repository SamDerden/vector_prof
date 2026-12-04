import assert from "node:assert/strict";
import test from "node:test";
import { juniorResponseContract } from "../lib/ai/junior-response-contract.ts";
import { generateValidatedResponse } from "../lib/ai/generate.ts";
import type { ChatMessage, LLMClient } from "../lib/ai/llm/client.ts";
import type { ValidationContext } from "../lib/ai/validate.ts";

const context: ValidationContext = {
  tier: "1-4", catalogProfessionIds: new Set(["p1"]), candidateProfessionIds: new Set(["p1"]),
  industryIds: new Set(["nature"]), answerRefs: new Set(["a1"]), activityTypes: new Set(["act1"]),
  juniorInterestRefs: {nature: new Set(["a1"])}, professionIndustryById: {p1: "nature"}
};
test("junior instructions use configured age limits and actual evidence", () => {
  const contract = juniorResponseContract(context);
  assert.equal(contract.max_sentence_words, 10);
  assert.equal(contract.max_interest_tags_if_ok, 3);
  assert.deepEqual(contract.allowed_interest_evidence, {nature: ["a1"]});
  assert.deepEqual(contract.allowed_activity_ids, ["act1"]);
});
test("junior correction omits older-track requirements and remains validated", async () => {
  const calls: ChatMessage[][] = [];
  const client: LLMClient = {async chat(messages) {
    calls.push(messages);
    return {text: calls.length === 1 ? "{}" : JSON.stringify({
      schema_version: "1.0.0", status: "ok", summary: "Тебе нравится природа.",
      interest_tags: [{industry_id: "nature", tag: "Природа", why: "Тебе интересно изучать растения.", evidence_refs: ["a1"]}],
      activity_ids: ["act1"], next_step: "Понаблюдай за растениями.", warnings: []
    }), latencyMs: 1};
  }};
  const result = await generateValidatedResponse(client, [{role: "user", content: "{}"}], context, Date.now()+10000);
  assert.equal(result.attempts, 2);
  assert.equal(calls.length, 2);
  const correction = JSON.parse(calls[1].at(-1)!.content);
  assert.deepEqual(correction.allowed_ids.professions, []);
  assert.deepEqual(correction.allowed_ids.profession_industries, []);
  assert.ok(correction.junior_response_contract);
  assert.doesNotMatch(correction.instruction, /related_trial_warning|industry_id должен соответствовать профессии/);
  assert.equal(result.validation.success, true);
});
