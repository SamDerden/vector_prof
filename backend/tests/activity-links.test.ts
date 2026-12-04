import assert from 'node:assert/strict';
import test from 'node:test';
import { register } from 'node:module';
import fs from 'node:fs';
register(new URL('./security-hooks.mjs', import.meta.url), import.meta.url);
const { validateResponse } = await import('../lib/ai/validate.ts');
const manifest=JSON.parse(fs.readFileSync(new URL('../prompts/manifest.json',import.meta.url),'utf8'));
for(const tier of ['5-8','9-11'] as const) test(`${tier} accepts catalog activity links and rejects invented IDs`,()=>{
 const data={schema_version:manifest[tier].schema.split('@')[1],status:'ok',summary:'Тебе интересно исследовать.',industries:[{industry_id:'ind',why:'Ты любишь природу.',evidence_refs:['q']}],hypotheses:[{profession_id:'prof',industry_id:'ind',why:'Ты любишь природу.',evidence_refs:['q'],activity_links:[{type:'trial_001',evidence_refs:['q']}],match_strength:'moderate',what_to_try:'Попробуй наблюдать.',trial_ids:[],...(tier==='9-11'?{program_ids:[],watch_out:'Проверь свой интерес.'}:{})}],next_step:'Попробуй занятие.',warnings:[],...(tier==='9-11'?{path_note:'Исследуй возможности.'}:{})};
 const ctx={tier,catalogProfessionIds:new Set(['prof']),candidateProfessionIds:new Set(['prof']),industryIds:new Set(['ind']),answerRefs:new Set(['q']),activityTypes:new Set(['trial_001'])};
 const valid=validateResponse(JSON.stringify(data),ctx);assert.equal(valid.success,true,JSON.stringify(valid));
 data.hypotheses[0].activity_links[0].type='invented';assert.equal(validateResponse(JSON.stringify(data),ctx).success,false);
});


test("elementary correction contract excludes profession fields and preserves grounded interests",async()=>{
 const {elementaryCorrectionContract}=await import("../lib/ai/generate.ts");
 const ctx={tier:"1-4" as const,catalogProfessionIds:new Set(["prof_001"]),candidateProfessionIds:new Set<string>(),industryIds:new Set(["ind_001","ind_002"]),answerRefs:new Set(["q1","q2"]),industryEvidenceRefs:{ind_001:new Set(["q1"]),ind_002:new Set(["q2"])},activityTypes:new Set(["trial_001"])};
 const contract=elementaryCorrectionContract(ctx);
 assert.equal("professions" in contract.allowed_ids,false);
 assert.deepEqual(contract.allowed_ids.evidence_by_industry,{ind_001:["q1"],ind_002:["q2"]});
 assert.match(contract.instruction,/10 слов/);assert.match(contract.instruction,/до 3 разных направлений/);
 const data={schema_version:"1.0.0",status:"ok",summary:"Тебе нравится узнавать новое.",interest_tags:[{industry_id:"ind_001",tag:"Техника",why:"Тебе интересно собирать модели.",evidence_refs:["q1"]}],activity_ids:["trial_001"],next_step:"Попробуй собрать модель вместе со взрослым.",warnings:[]};
 assert.equal(validateResponse(JSON.stringify(data),ctx).success,true);
 data.interest_tags[0].evidence_refs=["q2"];assert.equal(validateResponse(JSON.stringify(data),ctx).success,false);
 data.interest_tags[0].evidence_refs=["q1"];data.interest_tags.push({...data.interest_tags[0]});assert.equal(validateResponse(JSON.stringify(data),ctx).success,false);
});
