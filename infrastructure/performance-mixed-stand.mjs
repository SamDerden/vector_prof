// Real HTTP workload on the disposable Compose recovery stand only.
// No production target, no external Gateway, no user data, no rate-limit bypass.
// Account registration and SMTP/PDF are covered separately by account E2E;
// this workload measures anonymous diagnostic, catalogue, route, feedback,
// queued retrieval-only generation and cold admission under a shared IP.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { issueSessionProof, sessionProofCookieName } from "../backend/lib/session-proof.ts";

const env = process.env;
assert.equal(env.VECTOR_BACKUP_SCOPE, "synthetic");
assert.equal(env.VECTOR_POSTGRES_DB, "vector_dr_target");
assert.equal(env.VECTOR_REQUIRE_LIVE_AI, "false");
assert.ok(!env.AI_API_KEY && !env.AI_API_BASE_URL);
assert.ok(!env.DOCKER_HOST);
assert.ok(/^vector-dr-[a-z0-9]+$/.test(env.VECTOR_DR_PROJECT ?? ""));
assert.ok(env.VECTOR_DR_ENV_FILE);
const local = execFileSync("docker", ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"], { encoding: "utf8" }).trim();
assert.ok(local.startsWith("unix://"));
const composeArgs = ["compose", "--env-file", env.VECTOR_DR_ENV_FILE, "--file", "compose.yml", "--project-name", env.VECTOR_DR_PROJECT];
const docker = (args, input) => execFileSync("docker", [...composeArgs, ...args], { encoding: "utf8", input, timeout: 30000 }).trim();
const address = docker(["port", "frontend", "3001"]);
assert.match(address, /^127\.0\.0\.1:\d+$/);
const base = "http://" + address;
const psql = sql => docker(["exec", "-T", "postgres", "psql", "-X", "-qAt", "-v", "ON_ERROR_STOP=1", "-U", "vector", "-d", "vector_dr_target"], sql);
assert.equal(psql("SELECT current_database() || ':' || current_user;"), "vector_dr_target:vector");
const health = await fetch(base + "/api/health", { redirect: "error", signal: AbortSignal.timeout(10000) }).then(r => { assert.ok(r.ok); return r.json(); });
assert.equal(health.database, "connected");
assert.equal(health.revision, env.VECTOR_BUILD_REVISION);
assert.equal(health.aiConfigured, false);
assert.equal(health.readiness.generationWorker, "external-process");

const output = "test-results/mixed-load";
await mkdir(output, { recursive: true });
const report = { sha: env.VECTOR_BUILD_REVISION, kind: "isolated_http_no_live_gateway", levels: [], coldAdmission: null,
  scope: "Warm sessions: real diagnostics, catalogue, routes, feedback and 20% queued retrieval-only generation. Cold admission: 50 new sessions from one source IP. Excludes real AI, auth, PDF, SMTP and workshop load." };
const catalog = JSON.parse(readFileSync("backend/data/export/navigator.json", "utf8"));
const profession = catalog.professions.find(p => p.programs?.length);
assert.ok(profession);
const program = profession.programs[0].program_id;
assert.match(program, /^prog_\d{3,4}$/);
assert.match(profession.profession_id, /^prof_\d{3,4}$/);

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
function summary(rows) {
  const values = rows.map(r => r.ms).sort((a,b) => a-b);
  const statuses = {};
  for (const row of rows) statuses[row.status] = (statuses[row.status] ?? 0) + 1;
  const pct = q => values.length ? Math.round(values[Math.ceil(values.length*q)-1]) : null;
  return { requests: rows.length, statuses, p50Ms: pct(.5), p95Ms: pct(.95), p99Ms: pct(.99) };
}
function aggregate(rows) {
  const names = [...new Set(rows.map(r => r.operation))];
  return { ...summary(rows), operations: Object.fromEntries(names.map(name => [name, summary(rows.filter(r => r.operation === name))])) };
}
async function request(rows, operation, path, session, options = {}) {
  const start = performance.now();
  let status = "network_error";
  try {
    const headers = session ? { "X-Session-ID": session, Cookie: sessionProofCookieName(session) + "=" + issueSessionProof(session) } : {};
    const response = await fetch(base + path, { method: options.method ?? "GET", headers: {
      ...headers, ...(options.body === undefined ? {} : { "Content-Type": "application/json" }), ...options.headers
    }, body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(60000) });
    status = response.status;
    const type = response.headers.get("content-type") ?? "";
    const data = type.includes("application/json") ? await response.json() : (await response.arrayBuffer(), null);
    return { status, data };
  } finally { rows.push({ operation, status, ms: performance.now() - start }); }
}
function requireStatus(response, allowed, label) {
  assert.ok(allowed.includes(response.status), label + " HTTP " + response.status);
  return response.data;
}
function seed(ids) {
  const list = ids.map(id => "('" + id + "'::uuid)").join(",");
  psql("BEGIN; CREATE TEMP TABLE perf_ids(id uuid PRIMARY KEY) ON COMMIT DROP; INSERT INTO perf_ids VALUES " + list +
    "; INSERT INTO sessions(id,track_type,session_mode,expires_at) SELECT id,'explore','own',now()+interval '1 hour' FROM perf_ids;" +
    " INSERT INTO profiles(session_id,school_grade) SELECT id,10 FROM perf_ids; COMMIT;");
}
async function journey(rows, session, withGeneration, generationStats) {
  requireStatus(await request(rows, "home", "/", session), [200], "home");
  const questions = requireStatus(await request(rows,"questions","/api/diagnostic/questions?grade=10",session),[200],"questions");
  const clarifications = requireStatus(await request(rows,"clarifications","/api/clarification/questions?grade=10",session),[200],"clarifications");
  const answers = questions.questionnaire.blocks.flatMap(block => block.questions.map(q => ({questionId:q.id, answer:q.options?.[0] ?? "Синтетический ответ"})));
  const clarificationAnswers = clarifications.data.slice(0,6).map(q => ({questionId:q.question_id,answer:q.type==="multi_choice" ? [q.options[0].value] : q.options[0].value}));
  assert.ok(answers.length > 0 && clarificationAnswers.length === 6);
  const diagnostic = requireStatus(await request(rows,"diagnostic","/api/diagnostic/submit",session,{method:"POST",body:{answers,clarificationAnswers}}),[201],"diagnostic");
  requireStatus(await request(rows,"catalog","/api/professions",session),[200],"catalog");
  let job = null;
  let generationStarted = 0;
  if (withGeneration) {
    job = randomUUID();
    generationStarted = performance.now();
    const response = await request(rows,"generation_enqueue","/api/recommendations/generate",session,{method:"POST",headers:{"Idempotency-Key":job},body:{diagnosticId:diagnostic.diagnosticId}});
    if(response.status === 429) { generationStats.rejected429++; job = null; }
    else { requireStatus(response,[202],"generation enqueue"); generationStats.accepted++; }
  }
  requireStatus(await request(rows,"route_save","/api/education-route",session,{method:"PUT",body:{professionKey:profession.profession_id,completed:[],saved:["program:"+program],version:null}}),[201],"route save");
  const plan = requireStatus(await request(rows,"route_read","/api/education-route/unified",session),[200],"route read");
  const item = plan.items.find(x => x.key === "program:"+program);
  assert.ok(item, "saved canonical item");
  requireStatus(await request(rows,"route_update","/api/education-route/unified",session,{method:"PATCH",body:{key:item.key,sources:item.sources,progress:{status:"done",reflection:"useful"}}}),[200],"route update");
  const updated = requireStatus(await request(rows,"route_restore","/api/education-route/unified",session),[200],"route restore");
  assert.equal(updated.items.find(x=>x.key===item.key)?.progress?.status,"done");
  requireStatus(await request(rows,"feedback_write","/api/feedback",session,{method:"POST",body:{request_id:session,clarity:4,recommendations:4,navigation:4,usefulness:4,comment:"Синтетический стенд"}}),[201],"feedback write");
  const feedback = requireStatus(await request(rows,"feedback_restore","/api/feedback",session),[200],"feedback restore");
  assert.equal(feedback.saved,true);
  requireStatus(await request(rows,"session_restore","/api/session",session),[200],"session restore");
  if (job) {
    for (let attempt=0;attempt<45;attempt++) {
      const result = await request(rows,"generation_poll","/api/recommendations/jobs/"+job,session);
      if (result.status===200) { assert.equal(result.data.jobStatus,"completed"); assert.equal(result.data.generation?.mode,"retrieval_only"); generationStats.completed++; generationStats.elapsed.push(performance.now()-generationStarted); return; }
      requireStatus(result,[202],"generation poll");
      await delay(3000);
    }
    throw new Error("queued generation did not complete in 135 seconds");
  }
}

try {
  // Do not set or spoof IP headers. Observe the actual school-NAT admission gate.
  const coldRows=[];
  const cold=await Promise.allSettled(Array.from({length:50},()=>request(coldRows,"cold_session","/api/track/select",randomUUID(),{method:"POST",body:{trackType:"explore",schoolGrade:10}})));
  report.coldAdmission={...summary(coldRows), networkFailures:cold.filter(x=>x.status==="rejected").length};
  console.log("Cold admission",JSON.stringify(report.coldAdmission));
  assert.equal(cold.filter(x=>x.status==="rejected").length,0);
  assert.ok(coldRows.every(x=>[200,429].includes(x.status)));
  for (const users of [1,50,100,200,500]) {
    const ids=Array.from({length:users},()=>randomUUID());
    seed(ids);
    const rows=[];
    const generation={requested:Math.max(1,Math.round(users*.2)),accepted:0,rejected429:0,completed:0,elapsed:[]};
    const started=performance.now();
    const outcomes=await Promise.allSettled(ids.map((id,i)=>journey(rows,id,i<generation.requested,generation)));
    const durationMs=Math.round(performance.now()-started);
    const result={users, durationMs, throughputRps:Math.round(rows.length*1000/Math.max(1,durationMs)), ...aggregate(rows),
      journeysCompleted:outcomes.filter(x=>x.status==="fulfilled").length,
      failures:outcomes.filter(x=>x.status==="rejected").map(x=>String(x.reason?.message??"unknown error")).slice(0,20),
      failedJourneys:outcomes.filter(x=>x.status==="rejected").length,
      generation:{requested:generation.requested,accepted:generation.accepted,rejected429:generation.rejected429,completed:generation.completed,
        totalLatency:summary(generation.elapsed.map(ms=>({ms,status:"completed"})))}};
    report.levels.push(result);
    console.log("Mixed workload",JSON.stringify(result));
    await writeFile(output+"/report.json",JSON.stringify(report,null,2));
    assert.equal(result.failedJourneys,0,"mixed workload has failed journeys");
    assert.equal(generation.completed,generation.accepted,"accepted jobs must be completed");
  }
} finally {
  await writeFile(output+"/report.json",JSON.stringify(report,null,2));
}
