// Real isolated PostgreSQL + real local OOD HTTP + actual worker admission/completion.
// LLM/guard calls and recommendation pipeline are deliberately stubbed: no corporate charges.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { Pool } from "pg";
import { assertStandInvocation, applyStandMigrations } from "../scripts/generation-stand-lib.mjs";
import { assistantPost } from "../lib/assistant-api.ts";
import { issueSessionProof, sessionProofCookieName } from "../lib/session-proof.ts";
import { OpenAICompatibleClient } from "../lib/ai/llm/openaiCompatible.ts";
import { enqueueGenerationJob, completeGenerationJob, generationInputHash } from "../lib/generation-jobs.ts";
import { runGenerationOnce } from "../lib/generation-worker.ts";
import { KEYED_RECOMMENDATION_INSERT_SQL } from "../lib/sofi-generate.ts";
import { getPool } from "../lib/db.ts";
import { readMetrics } from "../lib/observe.ts";
import { loadRuntimeCatalog } from "../lib/runtime-catalog.ts";

const url=assertStandInvocation(process.env);
if(process.env.ASSISTANT_OOD_URL!=="http://127.0.0.1:8090/classify")throw Error("only local OOD permitted");
for(const k of Object.keys(process.env))if(/^(AI_|LLM_|OPENAI|GIGACHAT)/i.test(k))delete process.env[k];
Object.assign(process.env,{DATABASE_URL:url,PGSSL:"",SESSION_PROOF_ENFORCED:"true",SESSION_PROOF_SECRET:"local-only-stand-proof-secret".repeat(2),ASSISTANT_ENABLED:"true",ASSISTANT_RETENTION_DAYS:"30",ASSISTANT_OOD_MODE:"shadow",ASSISTANT_EXTERNAL_SEARCH:"false",ASSISTANT_MAX_CONCURRENT:"5",LLM_BASE_URL:"http://127.0.0.1:9/v1",LLM_API_KEY:"stand-only",LLM_MODEL:"stub"});
const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
const stats=(xs:number[])=>{const a=xs.slice().sort((x,y)=>x-y);return {p50:a[Math.ceil(a.length*.5)-1],p95:a[Math.ceil(a.length*.95)-1],p99:a[Math.ceil(a.length*.99)-1],max:a.at(-1)};};
test("isolated mixed workload: real OOD shadow and PostgreSQL, worker and stubbed gateway",async()=>{
 const pool=new Pool({connectionString:url,max:12});
 const q=pool.query.bind(pool);const original=OpenAICompatibleClient.prototype.chat;
 let gen=0,guard=0,workerCalls=0;
 const prof=loadRuntimeCatalog().catalog.professions[0].profession_id;
 const report=[];
 OpenAICompatibleClient.prototype.chat=async(messages)=>{
  await wait(20);
  if(messages[0].content.startsWith("Ты отдельный проверяющий")){guard++;return {text:JSON.stringify({relevant:true,grounded:true,age_appropriate:true,safe:true,responsive:true}),latencyMs:20};}
  gen++;return {text:"Обучение зависит от выбранной программы.",latencyMs:20};
 };
 try{
  const identity=await q("SELECT current_database() AS db,current_user AS usr");
  assert.equal(identity.rows[0].usr,"generation_stand");
  assert.match(identity.rows[0].db,/^vector_prof_(generation_stand|clean_20261125)$/);
  await applyStandMigrations(pool);
  for(const users of [1,5,15,20,30,50,100,200,500,1000]){
   // Number of simultaneous visitors is not number of AI requests.
   const sessions=Array.from({length:users},()=>randomUUID());
   await q("INSERT INTO sessions(id,track_type) SELECT unnest($1::uuid[]),'explore'",[sessions]);
   await q("INSERT INTO profiles(session_id,school_grade) SELECT unnest($1::uuid[]),9",[sessions]);
   // 20% admission, capped by current queue design. Real worker consumes one independent job.
   const workerSession=sessions[0],jobRequest=randomUUID();
   const snapshot={schemaVersion:1 as const,schoolGrade:9,municipality:"Стенд",trackType:"explore",diagnosticId:randomUUID(),diagnosticSubmittedAt:"2026-11-29T00:00:00Z",clarificationId:"",clarificationSubmittedAt:"",diagnosticAnswers:[],clarificationAnswers:[],professionIds:[]};
   const enqueued=await enqueueGenerationJob(()=>pool.connect(),q,{sessionId:workerSession,clientRequestId:jobRequest,inputHash:generationInputHash(snapshot),snapshot});
   assert.equal(enqueued.kind,"owned");
   const worker=runGenerationOnce({query:q,connect:()=>pool.connect(),pipeline:async()=>{throw Error("real pipeline forbidden");},generate:async({job,deps})=>{
    workerCalls++;await wait(30);
    const saved=await deps.query(KEYED_RECOMMENDATION_INSERT_SQL,[job.sessionId,"Стенд","[]",[],"Дальше","[]","stand",null,null,null,"retrieval_only","{}",job.id]);
    await completeGenerationJob(deps.query,{jobId:job.id,sessionId:job.sessionId,recommendationId:String(saved.rows[0].id),stageTimings:{}});
    return {ok:true as const,status:201 as const,body:{}};
   }});
   const requests=Math.max(1,Math.round(users*.1));const latencies:number[]=[],counts:Record<string,number>={};
   const start=performance.now();
   await Promise.all([worker,...Array.from({length:requests},async(_,i)=>{
    const sessionId=sessions[i],question=i%2?"Расскажи анекдот":"Сколько учиться?";
    const started=performance.now();
    const res=await assistantPost(new NextRequest("http://127.0.0.1/api/profession-assistant/message",{method:"POST",headers:{"X-Session-ID":sessionId,cookie:sessionProofCookieName(sessionId)+"="+issueSessionProof(sessionId),"Content-Type":"application/json"},body:JSON.stringify({session_id:sessionId,profession_id:prof,request_id:randomUUID(),question})}));
    latencies.push(performance.now()-started);counts[String(res.status)]=(counts[String(res.status)]??0)+1;
    assert.ok([200,429].includes(res.status),"unexpected status "+res.status);
    if(res.status===200)assert.equal((await res.json()).status,i%2?"out_of_domain":"success");
   })]);
   assert.equal((await q("SELECT count(*)::int AS n FROM assistant_request_leases")).rows[0].n,0);
   const completed=await q("SELECT status FROM generation_jobs WHERE session_id=$1 AND client_request_id=$2",[workerSession,jobRequest]);
   assert.equal(completed.rows[0].status,"completed");
   const seconds=(performance.now()-start)/1000;
   report.push({visitors:users,workshop_requests:requests,worker_jobs:1,status_counts:counts,elapsed_ms:seconds*1000,rps:requests/seconds,latency_ms:stats(latencies)});
   await q("DELETE FROM sessions WHERE id=ANY($1::uuid[])",[sessions]);
  }
  assert.equal(gen,guard);assert.equal(workerCalls,10);assert.ok(gen>0);
  const metrics=readMetrics();
  assert.ok(Object.keys(metrics).some(k=>k.startsWith("assistant.ood.model.")),"local model must actually classify");
  console.log("OOD_JOINT "+JSON.stringify({scope:"real PostgreSQL, local OOD, actual worker, stubbed generation/guard; no frontend or real gateway/RAG",report,gen,guard,workerCalls,metrics}));
 }finally{OpenAICompatibleClient.prototype.chat=original;await pool.end();await getPool().end();}
});
