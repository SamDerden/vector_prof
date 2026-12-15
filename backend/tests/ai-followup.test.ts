import assert from "node:assert/strict";
import test from "node:test";

import { generateValidatedResponse } from "../lib/ai/generate.ts";
import { buildPrompt } from "../lib/ai/prompts.ts";
import type { ValidationContext } from "../lib/ai/validate.ts";
import { prepareSofiInput } from "../lib/sofi-adapter.ts";
import { runSofiPipeline } from "../lib/sofi-pipeline.ts";

const context: ValidationContext = {
  tier: "9-11",
  catalogProfessionIds: new Set(["prof_001"]),
  candidateProfessionIds: new Set(["prof_001"]),
  industryIds: new Set(["ind_001"]),
  answerRefs: new Set(["A1"]),
  candidateEvidenceRefs: { prof_001: new Set(["A1"]) },
  professionIndustryById: { prof_001: "ind_001" },
  candidateTrialIds: { prof_001: new Set(["trial_024"]) },
  candidateProgramIds: { prof_001: new Set() },
  activityTypes: new Set(),
};

const why = "Интерес к ремонту механизмов можно проверить на практике. Инженер-механик ищет причины поломок оборудования.";
const payload = {
  schema_version: "1.0.0", status: "ok", summary: "Тебе интересно, как устроены механизмы.",
  next_step: "Рассмотри схему станка.", warnings: [],
  path_note: "Очень ".repeat(30) + "длинная рекомендация.",
  industries: [{ industry_id: "ind_001", why: "Поддерживает интерес.", evidence_refs: [] }],
  hypotheses: [{
    profession_id: "prof_001", industry_id: "ind_001", why, evidence_refs: ["A1"],
    activity_links: [{ type: "trial_099", evidence_refs: ["A1"] }],
    match_strength: "moderate", what_to_try: "Найди узлы на чертеже.",
    trial_ids: ["trial_024", "trial_999"], program_ids: ["prog_999"], watch_out: "",
  }],
};

test("prompt hashes validate with platform-specific line endings", async () => {
  for (const tier of ["1-4", "5-8", "9-11"] as const) {
    assert.ok((await buildPrompt(tier)).length > 0);
  }
});

test("a transient chat timeout gets a second attempt within the deadline without exposing invalid links", async () => {
  let calls = 0;
  const generated = await generateValidatedResponse({
    async chat() {
      if (++calls === 1) throw new Error("LLM_FAILED_ALL_ATTEMPTS: ECONNABORTED");
      return { text: JSON.stringify(payload), latencyMs: 1 };
    },
  }, [], context, Date.now() + 10000);
  const data = generated.validation.data;
  assert.equal(generated.attempts, 2);
  assert.ok("hypotheses" in data && "path_note" in data);
  assert.equal(data.hypotheses[0].why, why);
  assert.deepEqual(data.hypotheses[0].trial_ids, ["trial_024"]);
  assert.deepEqual(data.hypotheses[0].program_ids, []);
  assert.deepEqual(data.hypotheses[0].activity_links, []);
  assert.deepEqual(data.industries, []);
  assert.equal(data.path_note, "");
});

test("optional metadata repair does not make unsupported evidence valid", async () => {
  const answer = { ...payload, hypotheses: [{ ...payload.hypotheses[0], evidence_refs: ["A99"] }] };
  await assert.rejects(generateValidatedResponse({
    async chat() {
      return { text: JSON.stringify(answer), latencyMs: 1 };
    },
  }, [], context, Date.now() + 10000), /LLM_VALIDATION_FAILED.*A99/);
});

test("a middle-grade correction carries age wording and the profession's exact evidence references", async () => {
  const middleGradeContext: ValidationContext = { ...context, tier: "5-8", answerRefs: new Set(["A1", "A2"]) };
  const hypothesis = payload.hypotheses[0];
  const valid = {
    schema_version: payload.schema_version, status: "ok", summary: payload.summary,
    next_step: payload.next_step, warnings: [], industries: [],
    hypotheses: [{
      profession_id: hypothesis.profession_id, industry_id: hypothesis.industry_id, why: hypothesis.why,
      evidence_refs: ["A1"], activity_links: [], match_strength: hypothesis.match_strength,
      what_to_try: hypothesis.what_to_try, trial_ids: [],
    }],
  };
  const invalid = { ...valid, summary: "Это твои склонности.", hypotheses: [{ ...valid.hypotheses[0], evidence_refs: [] }] };
  let calls = 0;
  const result = await generateValidatedResponse({
    async chat(messages) {
      if (++calls === 1) {
        assert.match(messages[0].content, /стоп-слов: .*склонности/);
        assert.match(messages[0].content, /evidence_refs — непустой массив строк/);
        return { text: JSON.stringify(invalid), latencyMs: 1 };
      }
      const correction = JSON.parse(messages.at(-1)!.content);
      assert.ok(correction.validation_errors.some((error: string) => error.startsWith("hypotheses.0.evidence_refs:")));
      assert.ok(correction.forbidden_words.includes("склонности"));
      assert.deepEqual(correction.allowed_ids.evidence_by_profession.prof_001, ["A1"]);
      assert.match(correction.instruction, /непустой JSON-массив строк/);
      return { text: JSON.stringify(valid), latencyMs: 1 };
    },
  }, [], middleGradeContext, Date.now() + 10000);
  assert.equal(calls, 2);
  assert.deepEqual(result.validation.data, valid);
});

test("retrieval fallback reports both rejected chat attempts", async () => {
  const prepared = prepareSofiInput({
    profile: { schoolGrade: 9, municipality: "Екатеринбург" },
    diagnosticAnswers: [
      { questionId: "future_direction", answer: "Хочу проектировать механизмы" },
      { questionId: "tasks", answer: "Хочу попробовать отремонтировать оборудование" },
    ],
  });
  let calls = 0;
  const result = await runSofiPipeline({ prepared, professions: [] }, {
    client: { async chat() { calls++; return { text: "{}", latencyMs: 1 }; } },
  });
  assert.equal(calls, 2);
  assert.equal(result.generation?.mode, "retrieval_only");
  assert.equal(result.generation?.attempts, 2);
});

test("lexical fallback ranks a changed interest above the repeated generic answer", async (t) => {
  t.mock.method(console, "log", () => {});
  const oldModel = process.env.LLM_EMBEDDINGS_MODEL;
  const oldMock = process.env.USE_MOCK_EMBEDDINGS;
  delete process.env.LLM_EMBEDDINGS_MODEL;
  process.env.USE_MOCK_EMBEDDINGS = "false";
  t.after(() => {
    if (oldModel === undefined) delete process.env.LLM_EMBEDDINGS_MODEL;
    else process.env.LLM_EMBEDDINGS_MODEL = oldModel;
    if (oldMock === undefined) delete process.env.USE_MOCK_EMBEDDINGS;
    else process.env.USE_MOCK_EMBEDDINGS = oldMock;
  });
  const pairs = [
    ["Хочу проектировать механизмы, ремонтировать станки и разбираться в оборудовании", "ind_001"],
    ["Хочу создавать логотипы, макеты книг и оформление плакатов", "ind_012"],
    ["Хочу выращивать сельскохозяйственные растения, изучать плодородие и повышать урожайность", "ind_015"],
    ["Хочу измерять загрязнение воды и воздуха и проводить экологический мониторинг", "ind_016"],
  ];
  for (const [interest, expected] of pairs) {
    const prepared = prepareSofiInput({
      profile: { schoolGrade: 8, municipality: "Екатеринбург" },
      diagnosticAnswers: [
        { questionId: "future_direction", answer: interest },
        { questionId: "tasks", answer: "Хочу попробовать реальную задачу и обсудить, что получилось" },
      ],
    });
    const result = await runSofiPipeline({ prepared, professions: [] }, { retrievalOnly: true });
    assert.equal(result.generation?.retrievalMode, "lexical");
    const hypothesis = result.hypotheses?.[0] as { industry_id: string } | undefined;
    assert.equal(hypothesis?.industry_id, expected);
  }
});


test("a short valid response gets one correction without losing the best valid answer", async () => {
  const ids = ["prof_001", "prof_002", "prof_003", "prof_004", "prof_005"];
  const ctx: ValidationContext = {
    ...context,
    catalogProfessionIds: new Set(ids),
    candidateProfessionIds: new Set(ids),
    candidateEvidenceRefs: Object.fromEntries(ids.map(id => [id, new Set(["A1"])])),
    professionIndustryById: Object.fromEntries(ids.map(id => [id, "ind_001"])),
  };
  const full = { ...payload, path_note: "", industries: [], hypotheses: ids.map(profession_id => ({
    ...payload.hypotheses[0], profession_id, activity_links: [], trial_ids: [], program_ids: [],
  })) };
  const short = { ...full, hypotheses: full.hypotheses.slice(0, 2) };
  for (const failCorrection of [false, true]) {
    let calls = 0;
    const generated = await generateValidatedResponse({
      async chat() {
        calls++;
        if (calls === 2 && failCorrection) throw new Error("LLM_FAILED_ALL_ATTEMPTS: ECONNABORTED");
        return { text: JSON.stringify(calls === 1 ? short : full), latencyMs: 1 };
      },
    }, [], ctx, Date.now() + 10000);
    assert.equal(calls, 2);
    assert.ok("hypotheses" in generated.validation.data);
    assert.equal(generated.validation.data.hypotheses.length, failCorrection ? 2 : 5);
  }
});

test("supported full dossier retries honest no_match and corrects inconsistent low_signal without fabricating evidence",async()=>{
 const ids=["prof_001","prof_002","prof_003","prof_004","prof_005"];
 const ctx:ValidationContext={...context,answerRefs:new Set(["A1","A2"]),catalogProfessionIds:new Set(ids),candidateProfessionIds:new Set(ids),candidateEvidenceRefs:Object.fromEntries(ids.map(id=>[id,new Set(["A1"])])),professionIndustryById:Object.fromEntries(ids.map(id=>[id,"ind_001"]))};
 const full={...payload,path_note:"",industries:[],hypotheses:ids.map(profession_id=>({...payload.hypotheses[0],profession_id,activity_links:[],trial_ids:[],program_ids:[]}))};
 for(const status of ["no_match","low_signal"]){
  const empty={...full,status,hypotheses:[]};
  let calls=0;
  const result=await generateValidatedResponse({async chat(){calls++;return {text:JSON.stringify(calls===1?empty:full),latencyMs:1};}},[],ctx,Date.now()+10000);
  assert.equal(calls,2);assert.equal(result.validation.data.status,"ok");
  assert.ok("hypotheses" in result.validation.data);assert.equal(result.validation.data.hypotheses.length,5);
 }
 const noMatch={...full,status:"no_match",hypotheses:[]};
 let calls=0;
 const none=await generateValidatedResponse({async chat(){calls++;return {text:JSON.stringify(noMatch),latencyMs:1};}},[],{...ctx,candidateEvidenceRefs:{}},Date.now()+10000);
 assert.equal(calls,1);assert.equal(none.validation.data.status,"no_match");
 calls=0;
 const confirmed=await generateValidatedResponse({async chat(){calls++;return {text:JSON.stringify(noMatch),latencyMs:1};}},[],ctx,Date.now()+10000);
 assert.equal(calls,2);assert.equal(confirmed.validation.data.status,"no_match");
});

test("live false_low_signal metadata is reconciled only after correction and full validation",async()=>{
 const ctx:ValidationContext={...context,answerRefs:new Set(["A1","A2"])};
 const answer={...payload,industries:[],path_note:"",status:"low_signal",hypotheses:[{...payload.hypotheses[0],activity_links:[],trial_ids:[],program_ids:[]}]};
 let calls=0;
 const result=await generateValidatedResponse({async chat(messages){calls++;assert.ok(messages.some(m=>m.role==="system"&&m.content.includes("status low_signal запрещён")));return {text:JSON.stringify(answer),latencyMs:1};}},[],ctx,Date.now()+10000);
 assert.equal(calls,2);assert.equal(result.validation.data.status,"ok");assert.equal(result.sanitized,true);
 assert.ok("hypotheses" in result.validation.data);assert.deepEqual(result.validation.data.hypotheses,answer.hypotheses);
 for(const invalid of [{...answer,hypotheses:[{...answer.hypotheses[0],evidence_refs:["A99"]}]},{...answer,summary:"Недостаточно данных для рекомендаций."},{...answer,hypotheses:[]}]){
  await assert.rejects(generateValidatedResponse({async chat(){return {text:JSON.stringify(invalid),latencyMs:1};}},[],ctx,Date.now()+10000),/LLM_VALIDATION_FAILED/);
 }
});
test("junior runtime contract treats industries rather than empty profession candidates as the target",async()=>{
 const ctx:ValidationContext={...context,tier:"1-4",answerRefs:new Set(["A1","A2"]),candidateProfessionIds:new Set(),industryEvidenceRefs:{ind_001:new Set(["A1"])}};
 const answer={schema_version:"1.0.0",status:"low_signal",summary:"Тебе интересно изучать природу.",interest_tags:[{industry_id:"ind_001",tag:"Природа",why:"Тебе нравится наблюдать за растениями.",evidence_refs:["A1"]}],activity_ids:[],next_step:"Рассмотри растения рядом с домом.",warnings:[]};
 const result=await generateValidatedResponse({async chat(messages){assert.ok(messages.some(m=>m.role==="system"&&m.content.includes("Пустой candidates для младших — норма")));return {text:JSON.stringify(answer),latencyMs:1};}},[],ctx,Date.now()+10000);
 assert.equal(result.validation.data.status,"ok");assert.equal(result.sanitized,true);
 assert.ok("interest_tags" in result.validation.data);assert.deepEqual(result.validation.data.interest_tags,answer.interest_tags);
 await assert.rejects(generateValidatedResponse({async chat(){return {text:JSON.stringify({...answer,interest_tags:[{...answer.interest_tags[0],evidence_refs:["A2"]}]}),latencyMs:1};}},[],ctx,Date.now()+10000),/LLM_VALIDATION_FAILED/);
});

test("duplicate model recommendations are not accepted as five; only validated distinct items survive the final correction", async()=>{
 const ids=["prof_001","prof_002","prof_003","prof_004","prof_005"];
 const ctx:ValidationContext={...context,answerRefs:new Set(["A1","A2"]),catalogProfessionIds:new Set(ids),candidateProfessionIds:new Set(ids),candidateEvidenceRefs:Object.fromEntries(ids.map(id=>[id,new Set(["A1"])])),professionIndustryById:Object.fromEntries(ids.map(id=>[id,"ind_001"]))};
 const unique=ids.map(profession_id=>({...payload.hypotheses[0],profession_id,activity_links:[],trial_ids:[],program_ids:[]}));
 const repeated={...payload,industries:[],path_note:"",hypotheses:[...unique.slice(0,4),unique[0]]};
 let calls=0;
 const accepted=await generateValidatedResponse({async chat(messages){calls++;assert.ok(messages.some(m=>m.role==="system"&&m.content.includes("должен быть уникальным")));return {text:JSON.stringify(repeated),latencyMs:1};}},[],ctx,Date.now()+10000);
 assert.equal(calls,2);assert.equal(accepted.sanitized,true);
 assert.ok("hypotheses" in accepted.validation.data);
 assert.deepEqual(accepted.validation.data.hypotheses.map(h=>h.profession_id),ids.slice(0,4));
 for(const invalid of [{...unique[0],evidence_refs:["A99"]},{...unique[0],why:"У тебя талант. Ты точно станешь инженером."}]){
  await assert.rejects(generateValidatedResponse({async chat(){return {text:JSON.stringify({...repeated,hypotheses:[...unique.slice(0,4),invalid]}),latencyMs:1};}},[],ctx,Date.now()+10000),/LLM_VALIDATION_FAILED/);
 }
});


test("one supported candidate still triggers reconsideration of an empty senior result", async () => {
  const ctx = { ...context, answerRefs: new Set(["A1", "A2"]) };
  const full = { ...payload, path_note: "", industries: [], hypotheses: [{ ...payload.hypotheses[0], activity_links: [], trial_ids: [], program_ids: [] }] };
  let calls = 0;
  const result = await generateValidatedResponse({ async chat() {
    calls++; return { text: JSON.stringify(calls === 1 ? { ...full, status: "no_match", hypotheses: [] } : full), latencyMs: 1 };
  } }, [], ctx, Date.now() + 10000);
  assert.equal(calls, 2);
  assert.ok("hypotheses" in result.validation.data);
  assert.equal(result.validation.data.hypotheses.length, 1);
});

test("persistent empty senior model result falls back to actual evidence-backed candidates", async () => {
  const prepared = prepareSofiInput({
    profile: { schoolGrade: 9, municipality: "Екатеринбург" },
    diagnosticAnswers: [
      { questionId: "future_direction", answer: "Хочу проектировать механизмы, ремонтировать станки и разбираться в оборудовании" },
      { questionId: "tasks", answer: "Хочу попробовать реальную задачу и обсудить, что получилось" },
    ],
  });
  const expected = await runSofiPipeline({ prepared, professions: [] }, { retrievalOnly: true });
  assert.ok((expected.hypotheses?.length ?? 0) > 0, "fixture must have catalog-backed matches");
  let calls = 0;
  const empty = { ...payload, path_note: "", industries: [], status: "no_match", hypotheses: [] };
  const result = await runSofiPipeline({ prepared, professions: [] }, { client: { async chat() {
    calls++; return { text: JSON.stringify(empty), latencyMs: 1 };
  } } });
  assert.equal(calls, 2);
  assert.equal(result.generation?.mode, "retrieval_only");
  assert.equal(result.generation?.diagnostics?.fallbackReason, "validation");
  assert.deepEqual(result.hypotheses, expected.hypotheses);
});


test("partially grounded hypotheses cannot borrow evidence from another profession", async () => {
  const ctx = { ...context, answerRefs: new Set(["A1", "A2"]) };
  const full = { ...payload, path_note: "", industries: [], hypotheses: [{
    ...payload.hypotheses[0], activity_links: [], trial_ids: [], program_ids: [], evidence_refs: ["A1", "A2"],
  }] };
  await assert.rejects(generateValidatedResponse({async chat() {
    return {text:JSON.stringify(full),latencyMs:1};
  }}, [], ctx, Date.now()+10000), /evidence_refs не подтверждают выбранную профессию/);
});

test("persistent short senior model output yields the stronger catalog fallback without mislabeling AI", async () => {
  const prepared = prepareSofiInput({
    profile: { schoolGrade: 9, municipality: "Екатеринбург" },
    diagnosticAnswers: [
      { questionId: "future_direction", answer: "Хочу проектировать механизмы, ремонтировать станки и разбираться в оборудовании" },
      { questionId: "tasks", answer: "Хочу попробовать реальную задачу и обсудить, что получилось" },
    ],
  });
  const expected = await runSofiPipeline({prepared, professions: []}, {retrievalOnly:true});
  assert.ok(expected.hypotheses && expected.hypotheses.length > 1, "fixture must have multiple supported options");
  const h = expected.hypotheses[0];
  const short = {...payload, path_note:"", industries:[], hypotheses:[{
    ...payload.hypotheses[0], profession_id:h.profession_id, industry_id:h.industry_id,
    evidence_refs:h.evidence_refs, activity_links:[], trial_ids:[], program_ids:[],
  }]};
  let calls=0;
  const result=await runSofiPipeline({prepared, professions:[]},{client:{async chat(){
    calls++;return {text:JSON.stringify(short),latencyMs:1};
  }}});
  assert.equal(calls,2);
  assert.equal(result.generation?.mode,"retrieval_only");
  assert.equal(result.generation?.diagnostics?.fallbackReason,"validation");
  assert.deepEqual(result.hypotheses,expected.hypotheses);
});


test("all fifteen demo dossiers retain valid catalog-backed outcomes independently of the workshop",async(t)=>{
 const {getMockStudents}=await import("../lib/catalog-data.ts");
 const {mockStudentDiagnosticPayload}=await import("../lib/mock-students.ts");
 const {diagnosticSchema}=await import("../lib/schemas.ts");
 const {buildDossier,careerAnswers}=await import("../lib/ai/dossier.ts");
 const {loadRuntimeCatalog}=await import("../lib/runtime-catalog.ts");
 const students=getMockStudents();
 const catalog=loadRuntimeCatalog().catalog;
 const professions=new Map(catalog.professions.map(p=>[p.profession_id,p]));
 assert.equal(students.length,15);
 const matrix=[];
 for(const student of students){
  const submitted=diagnosticSchema.parse(mockStudentDiagnosticPayload(student));
  const prepared=prepareSofiInput({
   profile:{schoolGrade:student.grade,municipality:student.city},
   diagnosticAnswers:submitted.answers.map(a=>({...a,questionnaire:student.questionnaire_name})),
  });
  const dossier=buildDossier(prepared.rawAnswers,prepared.student);
  const knownRefs=new Set(careerAnswers(dossier).map(a=>a.ref));
  const allRefs=new Set(dossier.answers.map(a=>a.ref));
  let retrieved:import("../lib/ai/retrieval.ts").RetrievalResult|undefined;
  const result=await runSofiPipeline({prepared,professions:[]},{retrievalOnly:true,onRetrieval(value){retrieved=value;}});
  assert.ok(retrieved,"retrieval evidence required");
  const actual=retrieved as import("../lib/ai/retrieval.ts").RetrievalResult;
  const hypotheses=result.hypotheses??[];
  const tags=result.interest_tags??[];
  assert.equal(result.generation?.mode,"retrieval_only");
  assert.ok(["fallback","no_match","low_signal"].includes(result.status??""));
  if(student.grade<=5){
   assert.equal(hypotheses.length,0);
   assert.ok(tags.length<=3);
   for(const tag of tags){
    assert.ok(tag&&typeof tag==="object"&&"evidence_refs" in tag);
    const refs=tag.evidence_refs;
    assert.ok(Array.isArray(refs)&&refs.length>0&&refs.every(ref=>allRefs.has(ref)));
   }
   assert.equal(result.status==="fallback",tags.length>0);
  }else{
   const ids=hypotheses.map(h=>h.profession_id);
   assert.equal(new Set(ids).size,ids.length);
   assert.ok(ids.length<=5);
   for(const h of hypotheses){
    const p=professions.get(h.profession_id??"");
    assert.ok(p&&p.industry_id===h.industry_id);
    assert.ok(h.evidence_refs?.length);
    assert.ok(h.evidence_refs.every(ref=>knownRefs.has(ref)&&(actual.evidence[h.profession_id??""]??[]).includes(ref)));
   }
   assert.equal(result.status==="fallback",hypotheses.length>0);
   const supported=actual.professionIds.filter(id=>professions.has(id)&&(actual.evidence[id]??[]).some(ref=>knownRefs.has(ref)));
   if(supported.length>=5)assert.equal(hypotheses.length,5,"five evidence-backed catalog candidates are available");
  }
  matrix.push({demo:student.student_id,grade:student.grade,answers:submitted.answers.length,signalAnswers:knownRefs.size,retrieval:actual.mode,candidates:actual.professionIds.length,mode:result.generation?.mode,status:result.status,hypotheses:hypotheses.map(h=>({id:h.profession_id,evidenceCount:h.evidence_refs?.length??0})),interests:tags.length});
 }
 t.diagnostic("VECTOR_DEMO_RETRIEVAL_MATRIX "+JSON.stringify(matrix));
 assert.equal(matrix.length,15);
});
