import fs from "node:fs";
import {createLiveApiClient,assertAuthorizedTestTarget} from "./live-api-client.mjs";
const BASE=process.env.E2E_BASE_URL;
assertAuthorizedTestTarget(BASE);
if(BASE!=="https://vectorprof-production.up.railway.app"||process.env.GITHUB_RUN_ATTEMPT!=="1")throw Error("one-shot target guard");
const client=createLiveApiClient(BASE);
const api=client.request;
const health=await api("GET","/api/health");
const approvedRevisions=["a450e6fab8f5cb59a7f9ab0d7fb93d7079255507","c0fbd23cc443e798736edf321d67db5296d7a453","1643e8915dc0e80086edac494190abdd7890cd8b"];
if(health.status!==200||!approvedRevisions.includes(health.json?.revision))throw Error("backend revision not verified: "+health.json?.revision);
console.log(JSON.stringify({health:health.json?.revision}));
const data=JSON.parse(fs.readFileSync("data/mock_students_data.json","utf8"));
const fixtures=JSON.parse(fs.readFileSync("tests/fixtures/live-demo-clarifications.json","utf8"));
let failures=0;
for(const id of [1,2,9,5]){
 const s=data.find(v=>Number(v.student_id)===id);
 if(!s)throw Error("missing profile");
 const sid=crypto.randomUUID();
 const track=await api("POST","/api/track/select",sid,{trackType:"explore",schoolGrade:s.grade,demoStudentId:s.student_id});
 const answers=Object.entries(s.answers).map(([questionId,answer])=>({questionId,answer}));
 const diag=await api("POST","/api/diagnostic/submit",sid,{answers});
 const clar=await api("POST","/api/clarification/submit",sid,{answers:fixtures[String(id)]});
 if(track.status!==200||diag.status!==201||clar.status!==201||clar.json?.savedAnswers!==6){console.log(JSON.stringify({id,track:track.status,diagnostic:diag.status,clarification:clar.status}));failures++;break;}
 const gen=await client.generate(sid);
 if(![200,201].includes(gen.status)){console.log(JSON.stringify({id,status:gen.status,elapsedMs:gen.elapsedMs}));failures++;break;}
 const read=await api("GET","/api/recommendations",sid);
 const body=read.json??{};
 const g=body.generation??{};
 const h=Array.isArray(body.hypotheses)?body.hypotheses:[];
 const unique=new Set(h.map(v=>v.catalogProfessionId??v.professionId)).size;
 const reloaded=read.status===200&&body.recommendationId===gen.json?.recommendationId;
 console.log(JSON.stringify({id,grade:s.grade,status:gen.status,reloaded,queued:gen.queued,elapsedMs:gen.elapsedMs,model:body.model,mode:g.mode,retrievalMode:g.retrievalMode,promptVersion:g.promptVersion,hypotheses:h.length,unique,evidenceCounts:h.map(v=>Array.isArray(v.evidenceRefs)?v.evidenceRefs.length:null),diagnostics:g.diagnostics??null}));
 if(!reloaded||!g.diagnostics){failures++;break;}
}
if(failures)process.exitCode=1;