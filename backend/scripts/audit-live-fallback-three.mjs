import fs from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createLiveApiClient, assertAuthorizedTestTarget } from "./live-api-client.mjs";

const base=process.env.E2E_BASE_URL;
assert.equal(base,"https://vectorprof-production.up.railway.app");
assertAuthorizedTestTarget(base);
assert.equal(process.env.GITHUB_RUN_ATTEMPT,"1","No automatic repeat of paid test");
const c=createLiveApiClient(base),api=c.request;
const health=await api("GET","/api/health");
assert.equal(health.status,200);assert.equal(health.json.revision,process.env.EXPECTED_BACKEND_SHA);assert.equal(health.json.generationWorker,true);assert.equal(health.json.readiness.generationWorker,"external-process");assert.equal(health.json.sessionOwnership,true);
const prof=await api("GET","/api/professions"), steps=await api("GET","/api/self-guided-steps?grade=9");
assert.equal(prof.status,200);assert.equal(steps.status,200);
const uuids=prof.json.data.filter(x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x.id));
const catalog={professions:prof.json.data.length,withUuid:uuids.length,uniqueUuid:new Set(uuids.map(x=>x.id)).size,uniqueExternal:new Set(prof.json.data.map(x=>x.profession_id)).size,publishedSteps:steps.json.count};
console.log(JSON.stringify({kind:"catalog_api",...catalog}));
const students=JSON.parse(fs.readFileSync("data/mock_students_data.json","utf8")),fixture=JSON.parse(fs.readFileSync("tests/fixtures/fallback-three-clarifications.json","utf8"));
let report={backendSha:health.json.revision,catalog,profiles:[],route:null};
for(const id of [1,2,9]){
  const student=students.find(x=>Number(x.student_id)===id),session=randomUUID();
  assert.ok(student);assert.equal(fixture[id].length,6);
  const a=await api("POST","/api/track/select",session,{trackType:"explore",schoolGrade:student.grade,demoStudentId:student.student_id});assert.equal(a.status,200);
  const d=await api("POST","/api/diagnostic/submit",session,{answers:Object.entries(student.answers).map(([questionId,answer])=>({questionId,answer}))});assert.equal(d.status,201);
  const s=await api("POST","/api/clarification/submit",session,{answers:fixture[id]});assert.equal(s.status,201);assert.equal(s.json.savedAnswers,6);
  const gen=await c.generate(session);
  const saved=await api("GET","/api/recommendations",session);
  const g=saved.json?.generation??{},h=Array.isArray(saved.json?.hypotheses)?saved.json.hypotheses:[],diag=g.diagnostics??null;
  const item={id,grade:student.grade,status:gen.status,queued:gen.queued,elapsedMs:gen.elapsedMs,saved:saved.status===200&&saved.json.recommendationId===gen.json?.recommendationId,model:saved.json?.model,mode:g.mode,retrievalMode:g.retrievalMode,promptVersion:g.promptVersion,catalogVersion:g.catalogVersion,configVersion:g.configVersion,hypotheses:h.length,uniqueProfessions:new Set(h.map(x=>x.professionId??x.profession_id??x.catalogProfessionId)).size,activities:saved.json?.activityIds?.length??0,diagnostics:diag};
  report.profiles.push(item);console.log(JSON.stringify({kind:"profile",...item}));assert.ok(item.saved);assert.ok(diag,"New worker telemetry missing, no further paid tests");
  if(id===9){
    const keys=new Set(h.map(x=>x.professionId??x.profession_id??x.catalogProfessionId));
    const mapped=uuids.find(p=>keys.has(p.id)&&steps.json.data.some(x=>x.profession_id===p.profession_id))??uuids.find(p=>steps.json.data.some(x=>x.profession_id===p.profession_id));
    assert.ok(mapped);
    const step=steps.json.data.find(x=>x.profession_id===mapped.profession_id);
    const put=await api("PUT","/api/education-route",session,{professionKey:mapped.id,completed:[0],saved:[step.step_id],version:null});
    const get=await api("GET","/api/education-route?professionKey="+encodeURIComponent(mapped.id),session);
    const wrong=steps.json.data.find(x=>x.profession_id!==mapped.profession_id);
    const invalid=await api("PUT","/api/education-route",session,{professionKey:mapped.id,completed:[0],saved:[wrong.step_id],version:get.json?.version??1});
    report.route={matchedRecommendation:keys.has(mapped.id),saveStatus:put.status,readStatus:get.status,saved:get.json?.saved?.includes(step.step_id)??false,keyUnchanged:get.json?.professionKey===mapped.id,wrongProfessionRejected:invalid.status===422};
    console.log(JSON.stringify({kind:"uuid_route",...report.route}));assert.equal(put.status,201);assert.equal(get.status,200);assert.ok(report.route.saved&&report.route.keyUnchanged&&report.route.wrongProfessionRejected);
  }
  fs.writeFileSync("/tmp/vector-live-result/summary.json",JSON.stringify(report,null,2));
}
