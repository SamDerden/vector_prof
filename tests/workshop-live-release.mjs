// Authorized synthetic production workshop acceptance. No secrets, real pupil data or model text in artifacts.
import { chromium, request as playwrightRequest } from "playwright";
import { randomUUID, createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { readWorkshopLiveApproval } from "./workshop-live-approval.mjs";
const origin="https://vector-app.up.railway.app";
const approval=readWorkshopLiveApproval(process.env);
const out="test-results/workshop-live";
await mkdir(out,{recursive:true});
const report={origin,expectedRevision:approval.revision,health:null,api:[],browser:null,cleanup:true,complete:false};
const safeCode=x=>typeof x==="string"&&/^[a-zA-Z0-9_.-]{1,80}$/.test(x)?x:null;
const hash=x=>createHash("sha256").update(x).digest("hex");
async function save(){await writeFile(out+"/report.json",JSON.stringify(report,null,2))}
async function decode(r){return r.json().catch(()=>null)}
function headers(session){return {"X-Session-ID":session}}
async function context(grade,studentId){
 const session=randomUUID();
 const ctx=await playwrightRequest.newContext({baseURL:origin,extraHTTPHeaders:headers(session),timeout:65000,maxRedirects:0});
 try{
  const selected=await ctx.post("/api/track/select",{data:{trackType:"explore",schoolGrade:grade,demoStudentId:studentId}});
  assert.equal(selected.status(),200,"Synthetic session initialization");
  return {ctx,session};
 }catch(e){await ctx.dispose();throw e}
}
const global=await playwrightRequest.newContext({baseURL:origin,timeout:15000,maxRedirects:0});
let browser;
async function requireExpectedRevision(stage){
 const health=await global.get("/api/health"), h=await decode(health);
 const checkpoint={stage,http:health.status(),revision:safeCode(h?.revision),database:safeCode(h?.database),aiConfigured:h?.aiConfigured===true};
 (report.revisionChecks??=[]).push(checkpoint);
 if(stage==="start")report.health=checkpoint;
 assert.ok(health.ok()&&h?.database==="connected"&&h?.aiConfigured===true,`Unhealthy production at ${stage}`);
 assert.equal(h.revision,approval.revision,`Production revision changed at ${stage}; no further workshop requests`);
}
try{
 await requireExpectedRevision("start");
 const catalog=await global.get("/api/professions"), c=await decode(catalog);
 assert.ok(catalog.ok()&&Array.isArray(c?.data),"Catalog unavailable");
 const patterns=[/^биотехнолог$/iu,/программист|разработчик/iu,/инженер/iu,/архитектор/iu,/дизайнер|художник/iu,/^социальный работник$/iu];
 const chosen=patterns.map(p=>c.data.find(x=>p.test(x.name)&&/^prof_\d{3,4}$/.test(x.profession_id)));
 assert.ok(chosen.every(Boolean)&&new Set(chosen.map(x=>x.profession_id)).size===6&&chosen[5].profession_id==="prof_050","Six distinct actual professions including the social worker required");
 const students=JSON.parse(await readFile(new URL("../backend/data/mock_students_data.json",import.meta.url),"utf8"));
 const senior=students.find(x=>x.grade===9), junior=students.find(x=>x.grade>=6&&x.grade<=8);
 assert.ok(senior&&junior&&Number.isInteger(senior.student_id)&&Number.isInteger(junior.student_id));
 const cases=[
  {grade:senior.grade,id:senior.student_id,questions:[["Чем занимается специалист?","success"],["Какие навыки нужны?","success"],["А где этому учат?","success"]]},
  {grade:senior.grade,id:senior.student_id,questions:[["Какие школьные предметы нужны?","success"],["Как попробовать эту профессию?","success"],["Где учиться?","success"]]},
  {grade:senior.grade,id:senior.student_id,questions:[["Чем занимается эта профессия?","success"],["Что делает специалист?","success"],["Какие есть пробы?","success"]]},
  {grade:senior.grade,id:senior.student_id,questions:[["Как понять, подходит ли мне эта профессия?","success"],["Можно учиться после 9 класса?","success"],["Сколько учиться?","success"]]},
  {grade:junior.grade,id:junior.student_id,questions:[["Какие навыки мне пригодятся?","success"],["Какая зарплата?","insufficient_data"],["Расскажи анекдот","out_of_domain"]]},
  {grade:senior.grade,id:senior.student_id,questions:[["Чем занимается социальный работник?","success"],["А где этому учат?","success"]]},
 ];
 let fatal=false;
 for(let i=0;i<cases.length&&!fatal;i++){
  const prof=chosen[i], group=cases[i], {ctx,session}=await context(group.grade,group.id);
  try{
   const quota=await ctx.get("/api/profession-assistant/conversations?profession_id="+encodeURIComponent(prof.profession_id));
   const q=await decode(quota);
   if(!quota.ok()||!Number.isInteger(q?.quota?.profession_remaining)||q.quota.profession_remaining<3){report.api.push({case:"release_gate",http:quota.status(),error:safeCode(q?.error)});await save();throw Error("Workshop public access gate failed")}
   let conversation=null;
   const owned=new Set();
   try {
   for(const [question,expected] of group.questions){
    await requireExpectedRevision(`api-${report.api.length+1}`);
    const reqId=randomUUID(), started=Date.now();
    if(!conversation)owned.add(reqId);
    const res=await ctx.post("/api/profession-assistant/message",{data:{profession_id:prof.profession_id,session_id:session,request_id:reqId,conversation_id:conversation,question}});
    const j=await decode(res);
    const row={profession:prof.profession_id,grade:group.grade,question,expected,http:res.status(),status:safeCode(j?.status),error:safeCode(j?.error),ms:Date.now()-started,source:safeCode(j?.source_type),characters:typeof j?.answer==="string"?j.answer.length:0,digest:typeof j?.answer==="string"?hash(j.answer):null,history:false,pass:false};
    if(res.ok()&&typeof j?.conversation_id==="string"&&typeof j?.answer==="string"){
     if(conversation!==null)assert.equal(j.conversation_id,conversation,"A follow-up must not split an existing conversation");
     conversation=j.conversation_id;
     owned.add(conversation);
     const hist=await ctx.get("/api/profession-assistant/conversations?conversation_id="+encodeURIComponent(conversation));
     const data=await decode(hist);
     row.history=hist.ok()&&Array.isArray(data?.data)&&data.data.filter(x=>x.question===question&&x.answer===j.answer).length===1;
     row.pass=j.status===expected&&row.characters>0&&row.history&&(expected!=="success"||(j.source_type==="internal"&&j.sources?.some(x=>x.id===prof.profession_id)));
    }
    report.api.push(row);await save();
    if(res.status()===429||res.status()>=500){fatal=true;break;}
   }
   }finally{
    for(const id of owned)try{
     const clean=await ctx.delete("/api/profession-assistant/conversations?conversation_id="+encodeURIComponent(id));
     if(![204,404].includes(clean.status()))report.cleanup=false;
    }catch{report.cleanup=false;}
    await save();
   }
  }finally{await ctx.dispose()}
 }
 assert.equal(report.api.length,17,"15 original checks and the two social worker turns required");
 assert.ok(report.api.every(x=>x.pass),"One or more API cases failed");
 await requireExpectedRevision("before-browser");
 browser=await chromium.launch();
 const ctx=await browser.newContext({viewport:{width:1440,height:900}});
 await ctx.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
 const page=await ctx.newPage();
 report.browser={turns:[],desktop:false,mobile:false,history:false,verified:false};
 let browserSession=null, browserConversation=null;
 const browserOwned=new Set();
 try{
  await page.goto(origin+"/",{waitUntil:"domcontentloaded",timeout:30000});
  await page.getByRole("button",{name:/Демо-версия/}).click({timeout:20000});
  const index=students.indexOf(senior);
  await page.locator(".demo-card").nth(index).click({timeout:20000});
  await page.getByRole("button",{name:/Пройти 6 вопросов/}).click({timeout:20000});
  for(let step=0;step<6;step++){
   await page.locator(".illustrated-option").first().click({timeout:15000});
   if(step<5)await page.locator(".demo-quiz-actions").getByRole("button",{name:/Завершить опрос|Далее/}).click();
  }
  const generated=page.waitForResponse(async r=>{
   const path=new URL(r.url()).pathname;
   if(path!=="/api/recommendations/generate"&&!path.startsWith("/api/recommendations/jobs/"))return false;
   if(r.status()>=400||r.status()===201)return true;
   return r.status()===200&&(await r.json().catch(()=>null))?.status==="generated";
  },{timeout:100000});
  await page.locator(".demo-quiz-actions").getByRole("button",{name:/Завершить опрос|Далее/}).click();
  const response=await generated;
  assert.ok(response.ok(),"Diagnostic completion");
  const session=response.request().headers()["x-session-id"];
  assert.ok(session,"Browser session required");browserSession=session;
  await page.getByRole("heading",{name:"Мой профиль интересов"}).waitFor({timeout:15000});
  await page.getByRole("button",{name:/Посмотреть .*гипотезы/}).first().click();
  await page.getByRole("button",{name:/Изучить профессию/}).first().click({timeout:15000});
  const workshop=page.locator(".workshop");
  if(await workshop.getByRole("button",{name:"Открыть мастерскую"}).count())await workshop.getByRole("button",{name:"Открыть мастерскую"}).click();
  await workshop.getByRole("textbox",{name:"Твой вопрос"}).waitFor({timeout:15000});
  for(const [i,question] of ["Чем занимается специалист?","Какие навыки мне пригодятся?"].entries()){
   if(i===1)await page.setViewportSize({width:390,height:844});
   await requireExpectedRevision(`browser-turn-${i+1}`);
   const box=workshop.getByRole("textbox",{name:"Твой вопрос"});
   await box.fill(question);
   const pending=page.waitForResponse(r=>new URL(r.url()).pathname==="/api/profession-assistant/message"&&r.request().method()==="POST",{timeout:65000});
   await workshop.getByRole("button",{name:"Спросить",exact:true}).click();
   const reply=await pending,j=await reply.json().catch(()=>null);
   const sent=reply.request().postDataJSON();
   if(!sent?.conversation_id&&typeof sent?.request_id==="string")browserOwned.add(sent.request_id);
   if(reply.ok()&&typeof j?.conversation_id==="string")browserOwned.add(j.conversation_id);
   assert.ok(reply.ok()&&j?.status==="success"&&j?.source_type==="internal"&&j.sources?.length>0&&typeof j.answer==="string"&&j.answer.trim().length>0,"Live browser response");
   assert.ok(typeof j.conversation_id==="string","Saved browser conversation required");
   if(i===0)browserConversation=j.conversation_id;
   else{
    assert.equal(sent?.conversation_id,browserConversation,"Follow-up must send the original conversation ID");
    assert.equal(j.conversation_id,browserConversation,"Follow-up must stay in the original conversation");
   }
   const displayed=workshop.locator(".workshop-message-assistant").last();
   await displayed.waitFor({timeout:15000});
   assert.ok((await displayed.innerText()).replace(/\s+/g," ").includes(j.answer.replace(/\s+/g," ")),"Actual response rendered");
   const hist=await ctx.request.get(origin+"/api/profession-assistant/conversations?conversation_id="+encodeURIComponent(j.conversation_id),{headers:headers(session),timeout:15000});
   const data=await decode(hist);
   const saved=hist.ok()&&Array.isArray(data?.data)&&data.data.some(x=>x.question===question&&x.answer===j.answer);
   assert.ok(saved,"The exact browser question and answer must persist");
   report.browser.history=i===0?saved:report.browser.history&&saved;
   report.browser.turns.push({http:reply.status(),status:j.status,characters:j.answer.length,digest:hash(j.answer),sources:j.sources.length});
   if(i===0)report.browser.desktop=true;else report.browser.mobile=true;
   // Screenshot only the static page shell with live answer text covered to avoid publishing generated content.
   await page.screenshot({path:out+(i===0?"/desktop.png":"/mobile.png"),fullPage:true,mask:[workshop.locator(".workshop-dialog")],animations:"disabled",timeout:15000});
   await save();
  }
  await requireExpectedRevision("browser-restore");
  await page.reload({waitUntil:"domcontentloaded"});
  await page.getByRole("button",{name:/Посмотреть профессиональные гипотезы/}).click({timeout:20000});
  await page.getByRole("button",{name:/Изучить профессию/}).first().click({timeout:15000});
  await workshop.getByRole("heading",{name:"Мастерская профессий"}).waitFor();
  if(await workshop.getByRole("button",{name:"Открыть мастерскую"}).count())await workshop.getByRole("button",{name:"Открыть мастерскую"}).click();
  const restored=workshop.locator(".workshop-message-assistant p");
  await restored.nth(1).waitFor({timeout:20000});
  const texts=await restored.allTextContents();
  report.browser.restored=texts.length===2&&texts.every((text,i)=>hash(text)===report.browser.turns[i].digest);
  assert.ok(report.browser.restored,"Both saved replies must reappear in order after reload");
  report.browser.verified=report.browser.restored&&report.browser.desktop&&report.browser.mobile&&report.browser.history&&report.browser.turns.length===2;
 }finally{
  if(browserSession)for(const id of browserOwned)try{
   const clean=await ctx.request.delete(origin+"/api/profession-assistant/conversations?conversation_id="+encodeURIComponent(id),{headers:headers(browserSession),timeout:15000});
   if(![204,404].includes(clean.status()))report.cleanup=false;
  }catch{report.cleanup=false;}
  await ctx.close();
 }
 await requireExpectedRevision("finish");
 report.complete=report.api.every(x=>x.pass)&&report.browser.verified&&report.cleanup;
}finally{await global.dispose();if(browser)await browser.close();await save();console.log(JSON.stringify(report))}
assert.ok(report.complete,"Workshop acceptance incomplete");
