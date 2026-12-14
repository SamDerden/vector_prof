import assert from "node:assert/strict";
import test from "node:test";
import { classifyFallback, createGenerationCounters, safeRetrievalCodes, safeValidationReasons } from "../lib/ai/generation-diagnostics.ts";
test("fallback classification never returns raw text or secrets",()=>{
  assert.equal(classifyFallback(new Error("LLM_VALIDATION_FAILED: generated sensitive text")),"validation");
  assert.equal(classifyFallback(new Error("LLM_CORRECTION_FAILED: private response")),"correction_failed");
  assert.equal(classifyFallback(new Error("LLM_FAILED_ALL_ATTEMPTS: ECONNABORTED")),"gateway_timeout");
  assert.equal(classifyFallback(new Error("LLM_FAILED_ALL_ATTEMPTS: HTTP 429")),"gateway_rate_limit");
  assert.equal(classifyFallback(new Error("FATAL_LLM_ERROR: 401")),"gateway_http");
  assert.equal(classifyFallback(new Error("Bearer secret")),"internal");
  assert.equal(classifyFallback(new Error("Не заданы LLM_BASE_URL, LLM_API_KEY или LLM_MODEL в .env")),"gateway_config");
  assert.equal(classifyFallback(new Error("CIRCUIT_OPEN: Используется резервный ответ.")),"circuit_open");
  assert.deepEqual(safeRetrievalCodes(["embedding_unavailable_lexical_fallback","secret","embedding_unavailable_lexical_fallback"]),["embedding_unavailable_lexical_fallback"]);
});
test("partial reported usage is distinct from complete cost and token accounting",()=>{
  const c=createGenerationCounters();
  c.observe({status:"response",rawHypothesisCount:2,errors:["private generated text"],usage:{prompt_tokens:100,completion_tokens:10,total_tokens:110},providerCostUsd:.01});
  c.observe({status:"request_error",reason:"LLM_FAILED_ALL_ATTEMPTS: HTTP 503"});
  const s=c.summary();
  assert.equal(s.requests,2);assert.equal(s.responses,1);assert.equal(s.rawHypotheses,2);assert.equal(s.validationErrors,1);
  assert.deepEqual(s.reportedTokens,{prompt:100,completion:10,total:110});
  assert.equal(s.usageComplete,false);assert.equal(s.reportedCostUsd,.01);assert.equal(s.costComplete,false);
  assert.equal(s.lastRequestError,"gateway_http");assert.equal(JSON.stringify(s).includes("private"),false);
});
test("unknown provider token and cost values are never represented as zero",()=>{
  const c=createGenerationCounters();c.observe({status:"response",usage:{prompt_tokens:"10"},providerCostUsd:undefined});
  assert.equal(c.summary().reportedTokens,null);assert.equal(c.summary().reportedCostUsd,null);
  assert.equal(c.summary().usageComplete,false);assert.equal(c.summary().costComplete,false);
});

test("validation diagnostics expose only fixed categories and field paths",()=>{
 const errors=["invalid_json: private student answer", "hypotheses[2].why: предложение превышает 12 слов","hypotheses.1.profession_id: Invalid input: expected string, received undefined","hypotheses[2]: профессии SECRET нет среди кандидатов","hypotheses[1].evidence_refs: выдуманный ref SECRET","hypotheses[1]: укажи хотя бы одну ссылку из evidence_refs этой профессии","hypotheses.1.SECRET: personal information","schema_version: ожидалась 1, получена SECRET"];
 assert.deepEqual(safeValidationReasons(errors),["hypotheses.evidence_refs:unknown_evidence","hypotheses.profession_id:schema_field","hypotheses.why:sentence_length","hypotheses:not_candidate","hypotheses:profession_evidence","invalid_json","schema_other","schema_version"]);
 assert.equal(JSON.stringify(safeValidationReasons(errors)).includes("SECRET"),false);
 assert.deepEqual(safeValidationReasons(null),[]);
});
