import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { validateFreezeEmbeddingIndex } from "../lib/ai/freeze-embedding.ts";
import { loadRuntimeCatalog } from "../lib/runtime-catalog.ts";

const { origin, catalog } = loadRuntimeCatalog(fileURLToPath(new URL("../", import.meta.url)));
const index=JSON.parse(readFileSync(new URL("../data/catalog.index.json",import.meta.url),"utf8"));

test("RAG index matches the active Data Freeze snapshot, including chunk text and metadata", () => {
 assert.equal(origin, "data_freeze_1");
 assert.equal(index.catalog_version, catalog.version, "Stale index catalog version");
 assert.equal(index.entries.length, catalog.chunks.length, "Missing or extra indexed chunks");
 assert.ok(index.entries.length > 0, "Index is empty");
 assert.deepEqual(validateFreezeEmbeddingIndex(index, catalog), []);
});
test("every RAG profession and industry reference belongs to the active catalog", () => {
 const professions = new Set(catalog.professions.map(profession => profession.profession_id));
 const industries = new Set(catalog.industries.map(industry => industry.id));
 const unknown=[];
 for(const e of index.entries){
  const p=e.metadata?.profession_id, i=e.metadata?.industry_id;
  if(p&&!professions.has(p))unknown.push('profession '+p);
  if(i&&!industries.has(i))unknown.push('industry '+i);
 }
 assert.deepEqual(unknown,[]);
});
test("RAG index vectors have a consistent finite dimension",()=>{
 const dimensions=new Set(index.entries.map(e=>e.vector?.length));
 assert.equal(dimensions.size,1,"Mixed embedding dimensions");
 assert.ok([...dimensions][0]>0,"Empty embedding vectors");
 for(const [i,e] of index.entries.entries()){
  assert.ok(e.vector.every(v=>typeof v==="number"&&Number.isFinite(v)),"Invalid vector at index "+i);
 }
});
