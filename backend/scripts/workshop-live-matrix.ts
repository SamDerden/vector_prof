// Bounded operator-only release test. No public activation, no real pupils or account data.
// Run in a separate pre-deploy process; flags below are process-local and never written to Railway.
// At most 13 pairs of generation and verifier calls plus one bounded repair pair per question or load testing. No text/credentials in logs.
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { POST as track } from "../app/api/track/select/route.ts";
import { assistantPost, assistantHistory } from "../lib/assistant-api.ts";
import { loadRuntimeCatalog } from "../lib/runtime-catalog.ts";
import { readChatGateway } from "../lib/ai/gateway-env.ts";
import { workshopReleaseDiagnostics } from "../lib/workshop-release-diagnostics.ts";
import { getPool } from "../lib/db.ts";
import { readMetrics } from "../lib/observe.ts";

if(!process.argv.includes("--authorized-live")||!process.argv.includes("--local-handlers-only"))process.exit(2);
// Resume a stopped matrix only at a group boundary, keeping the original total call budget.
const startGroup=process.argv.includes("--resume-group-3")?2:0;
const config=workshopReleaseDiagnostics();
const gateway=readChatGateway(process.env);
const report:{config:typeof config;budget:Record<string,unknown>;cases:Array<Record<string,unknown>>;cleanup:boolean;complete:boolean;error?:string}={config,budget:{status:"not_run"},cases:[],cleanup:true,complete:false};
const safeCode=(value:unknown)=>typeof value==="string"&&/^[a-z_0-9]{1,80}$/.test(value)?value:null;
const finite=(value:unknown)=>typeof value==="number"&&Number.isFinite(value)&&value>=0?value:null;
const origin="https://vector-app.up.railway.app";
function req(session:string,path:string,method="GET",cookie="",body?:unknown){
 return new NextRequest(origin+path,{method,headers:{"X-Session-ID":session,"Content-Type":"application/json",...(cookie?{cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
}
const sessions:Array<{id:string;cookie:string;conversations:Set<string>}>=[];
const flags=["ASSISTANT_ENABLED","ASSISTANT_ACCESS_SCOPE","ASSISTANT_GUARD_APPROVED"] as const;
const originals=flags.map(k=>[k,process.env[k]] as const);
try {
 if(!config.gatewayConfigured||!config.expectedModel||!config.corporateEndpoint||!config.retentionValid||!config.rulesMode||!config.externalSearchDisabled||!gateway)throw Error("config_gate");
 // Read only the current key's limits from the same authorized gateway. No key query parameter,
 // no admin route, no raw response or identifiers in logs; never follow redirects.
 if(process.argv.includes("--owner-confirmed-budget")) report.budget={status:"owner_attested",metadataChecked:false};
 else try{
  const res=await fetch(gateway.baseUrl+"/key/info",{headers:{Authorization:"Bearer "+gateway.apiKey},redirect:"error",signal:AbortSignal.timeout(6000)});
  report.budget={http:res.status,status:res.ok?"read":"unavailable"};
  if(res.ok){
   const data=await res.json();const info=data?.info;
   const max=finite(info?.max_budget),spend=finite(info?.spend);
   report.budget={...report.budget,finiteBudget:max!==null,remainingPositive:max!==null&&spend!==null?max>spend:null,rpmLimit:finite(info?.rpm_limit),tpmLimit:finite(info?.tpm_limit),maxParallel:finite(info?.max_parallel_requests),modelBudgetConfigured:finite(info?.model_max_budget?.[gateway.model])!==null,modelSpendKnown:finite(info?.model_spend?.[gateway.model])!==null};
  }
 }catch{report.budget={status:"unavailable"};}
 if(report.budget.remainingPositive===false)throw Error("gateway_budget_exhausted");
 // Scope is changed ONLY for this offline handler process with synthetic sessions. No listening
 // socket, no environment writes, no customer access, actual session proof and production guard.
 process.env.ASSISTANT_ENABLED="true";process.env.ASSISTANT_ACCESS_SCOPE="showcase";process.env.ASSISTANT_GUARD_APPROVED="true";
 const {catalog}=loadRuntimeCatalog();
 const patterns=[/^биотехнолог$/iu,/программист|разработчик/iu,/инженер/iu,/архитектор/iu,/дизайнер|художник/iu];
 const professions=patterns.map(p=>catalog.professions.find(x=>p.test(x.name)));
 if(professions.some(x=>!x)||new Set(professions.map(x=>x?.profession_id)).size!==5)throw Error("catalog_fixture");
 const students:Array<{grade:number;student_id:number}>=JSON.parse(await readFile(new URL("../data/mock_students_data.json",import.meta.url),"utf8"));
 const senior=students.find(x=>x.grade===9),junior=students.find(x=>x.grade>=6&&x.grade<=8);
 if(!senior||!junior||!Number.isInteger(senior.student_id)||!Number.isInteger(junior.student_id))throw Error("demo_fixture");
 const groups=[
 {student:senior,questions:[["Чем занимается специалист?","success"],["Какие навыки нужны?","success"],["А где этому учат?","success"]]},
 {student:senior,questions:[["Какие школьные предметы нужны?","success"],["Как попробовать эту профессию?","success"],["Где учиться?","success"]]},
 {student:senior,questions:[["Чем занимается эта профессия?","success"],["Что делает специалист?","success"],["Какие есть пробы?","success"]]},
 {student:senior,questions:[["Как понять, подходит ли мне эта профессия?","success"],["Можно учиться после 9 класса?","success"],["Сколько учиться?","success"]]},
 {student:junior,questions:[["Какие навыки мне пригодятся?","success"],["Какая зарплата?","insufficient_data"],["Расскажи анекдот","out_of_domain"]]},
 ];
 for(let i=startGroup;i<groups.length;i++){
  const group=groups[i],prof=professions[i]!,session={id:randomUUID(),cookie:"",conversations:new Set<string>()};
  sessions.push(session);
  const selected=await track(req(session.id,"/api/track/select","POST","",{trackType:"explore",schoolGrade:group.student.grade,demoStudentId:group.student.student_id}));
  const cookie=selected.headers.get("set-cookie");
  if(!selected.ok||!cookie)throw Error("session_initialization");
  session.cookie=cookie.split(";")[0];
  const quota=await assistantHistory(req(session.id,"/api/profession-assistant/conversations?profession_id="+prof.profession_id,"GET",session.cookie));
  if(!quota)throw Error("quota_initialization");
  const quotaData=await quota.json();
  if(!quota.ok||quotaData?.quota?.profession_remaining!==5)throw Error("quota_initialization");
  let conversation:string|null=null;
  for(let j=0;j<group.questions.length;j++){
   const [question,expected]=group.questions[j],requestId=randomUUID(),started=Date.now();
   const before=readMetrics();
   const body:{profession_id:string;session_id:string;request_id:string;conversation_id:string|null;question:string}={profession_id:prof.profession_id,session_id:session.id,request_id:requestId,conversation_id:conversation,question};
   const result=await assistantPost(req(session.id,"/api/profession-assistant/message","POST",session.cookie,body));
   const latency=Date.now()-started;
   if(!result)throw Error("live_case_failed");
   const data=await result.json();
   if(typeof data?.conversation_id==="string"&&result.ok){conversation=data.conversation_id;session.conversations.add(conversation!);}
   // Failed initial attempts may have created an empty conversation under the request id.
   if(!body.conversation_id)session.conversations.add(requestId);
   let history=false,replay=false;
   if(result.ok&&conversation&&typeof data.answer==="string"){
    const hist=await assistantHistory(req(session.id,"/api/profession-assistant/conversations?conversation_id="+conversation,"GET",session.cookie));
    const h=hist?await hist.json():null;history=Boolean(hist?.ok)&&Array.isArray(h?.data)&&h.data.some((x:{question?:unknown;answer?:unknown})=>x.question===question&&x.answer===data.answer);
    if(j===0&&i===0){
     const repeat=await assistantPost(req(session.id,"/api/profession-assistant/message","POST",session.cookie,body));
     const r=repeat?await repeat.json():null;replay=Boolean(repeat?.ok)&&r.replayed===true&&r.answer===data.answer;
    }else replay=true;
   }
   const valid=result.ok&&data?.status===expected&&typeof data.answer==="string"&&data.answer.length>0&&history&&replay&&(expected!=="success"||(data.source_type==="internal"&&data.sources?.some((x:{id?:unknown})=>x.id===prof.profession_id)));
   const after=readMetrics();
   const metrics=Object.fromEntries(Object.entries(after).filter(([k,v])=>/^assistant\.(?:guard\.(?:approved|rejected|unavailable|unverified_quantity|unverified_named_entity|generated_link_or_contact|reason\.(?:provider_unavailable|invalid_candidate|unverified_quantity|unverified_named_entity|generated_link_or_contact|age_or_security|deadline|truncated|malformed_verdict_json|malformed_verdict_schema|negative_verdict)|criterion\.(?:relevant|grounded|age_appropriate|safe|responsive))|gateway\.(?:cost_reported|cost_unreported|total_tokens|usage_reported)|generation\.calls)$/.test(k)&&v>(before[k]??0)).map(([k,v])=>[k,v-(before[k]??0)]));
   const origin=data?.sources?.[0]?.origin;
   const live=valid&&expected==="success"&&origin==="gigachat"&&metrics["assistant.guard.approved"]>0&&metrics["assistant.generation.calls"]>0;
   const pass=expected==="success"?live:valid;
   const catalog=expected==="success"&&origin==="catalog"&&result.ok&&history&&replay&&data.source_type==="internal"&&data.sources[0].id===prof.profession_id&&
    typeof data.answer==="string"&&data.answer.trim().length>0&&["success","insufficient_data"].includes(data.status);
   report.cases.push({live,catalog,metrics,case:i*3+j+1,profession:prof.profession_id,grade:group.student.grade,expected,status:safeCode(data?.status),error:safeCode(data?.error),http:result.status,latencyMs:latency,history,replay,pass});
   // Avoid additional provider usage after an infrastructure failure, rate limit or guard failure.
   if(result.status===429)throw Error("live_case_failed");
   // In the explicitly resumed segment each candidate is still tested only once;
   // record failures without retrying, preserving the original 15-case call ceiling.
   if(result.status>=500&&startGroup===0&&(!process.argv.includes("--owner-confirmed-budget")||result.status!==502||!metrics["assistant.guard.rejected"]))throw Error("live_case_failed");
  }
 }
 report.complete=report.cases.length===15-startGroup*3&&report.cases.every(x=>x.pass===true);
}catch(error){const code=error instanceof Error?error.message:"";report.error=/^(?:config_gate|gateway_budget_exhausted|catalog_fixture|demo_fixture|session_initialization|quota_initialization|live_case_failed)$/.test(code)?code:"unexpected";}
finally {
 // Only delete conversations owned by these freshly generated synthetic sessions. Sessions
 // themselves are demo fixtures and expire normally; no raw identifiers are logged.
 for(const s of sessions)if(s.cookie)for(const id of s.conversations)try{
  const response=await assistantHistory(req(s.id,"/api/profession-assistant/conversations?conversation_id="+id,"DELETE",s.cookie),true);
  if(response?.status!==204&&response?.status!==404)report.cleanup=false;
 }catch{report.cleanup=false;}
 for(const [key,value] of originals){if(value===undefined)delete process.env[key];else process.env[key]=value;}
 await getPool().end().catch(()=>undefined);
 console.info("WORKSHOP_LIVE_MATRIX",JSON.stringify(report));
}
// Only the explicitly selected demonstration scope may accept a verified
// catalog response. A public release still requires the full live matrix.
const demoReady=report.cleanup&&!report.error&&startGroup===0&&report.cases.length===15&&
 report.cases.every(c=>c.pass===true||c.catalog===true)&&new Set(report.cases.filter(c=>c.live).map(c=>c.profession)).size>=3;
console.info("WORKSHOP_DECISION",JSON.stringify({demoReady,liveComplete:report.complete,live:report.cases.filter(c=>c.live).length,catalog:report.cases.filter(c=>c.catalog).length}));
if(!report.cleanup||(!report.complete&&!(config.scopeStatus==="showcase"&&demoReady)))process.exitCode=1;
