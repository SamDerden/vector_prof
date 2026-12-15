import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = readFileSync(fileURLToPath(new URL("../lib/sofi-pipeline.ts", import.meta.url)), "utf8");

test("failed retrieval does not falsely report semantic search", () => {
  assert.match(source, /function emptyRetrieval\([\s\S]*?mode: "lexical" as const/);
});

test("degraded AI or lexical results are not written into recommendation cache", () => {
  assert.match(source, /if \(!audit && mode === "llm" && retrieval\.mode === "semantic" && hasCacheableRecommendations\(result, tier\)\) \{\s*setCache\(cacheKey, result\)/);
});

test("only usable successes are cacheable in each age tier", async () => {
  const { hasCacheableRecommendations } = await import("../lib/ai/cache.ts");
  assert.equal(hasCacheableRecommendations({ status: "no_match", interest_tags: [] }, "1-4"), false);
  assert.equal(hasCacheableRecommendations({ status: "ok", interest_tags: [] }, "1-4"), false);
  assert.equal(hasCacheableRecommendations({ status: "ok", interest_tags: [{}] }, "1-4"), true);
  assert.equal(hasCacheableRecommendations({ status: "fallback", hypotheses: [{}] }, "9-11"), false);
  assert.equal(hasCacheableRecommendations({ status: "ok", hypotheses: [] }, "9-11"), false);
  assert.equal(hasCacheableRecommendations({ status: "ok", hypotheses: [{}] }, "9-11"), true);
});
