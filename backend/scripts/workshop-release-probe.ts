// Explicit operator-only, bounded release probe. No pupil data, messages in DB or secret output.
// Invoke with: node --experimental-strip-types --import ./tests/register-app-alias.mjs scripts/workshop-release-probe.ts --authorized-live
import { workshopReleaseDiagnostics } from "../lib/workshop-release-diagnostics.ts";
import { loadRuntimeCatalog } from "../lib/runtime-catalog.ts";
import { professionContext, classifyQuestion, restrictJuniorAnswer } from "../lib/assistant-policy.ts";
import { OpenAICompatibleClient } from "../lib/ai/llm/openaiCompatible.ts";
import { verifyAssistantAnswer } from "../lib/assistant-answer-guard.ts";
import { collectAssistantMetrics } from "../lib/observe.ts";
import { getPool } from "../lib/db.ts";
import { checkSmtpConnectivity } from "../lib/auth/email-delivery.ts";

if (!process.argv.includes("--authorized-live")) {
  console.error("Explicit authorized live probe required");
  process.exit(2);
}
const diagnostic = workshopReleaseDiagnostics();
const report = { config: diagnostic, schema: false, catalog: false, rules: false, junior: false,
  gateway: "not_run", verifier: "not_run", smtp: "not_run", reportedCostUsd: null as number | null,
  generationMs: null as number | null, guardMs: null as number | null };
let pool: ReturnType<typeof getPool> | undefined;
try {
  pool = getPool();
  const schema = await pool.query(`SELECT bool_and(to_regclass(name) IS NOT NULL) AS present FROM unnest($1::text[]) AS names(name)`,
    [["assistant_conversations","assistant_messages","assistant_request_leases","assistant_profession_usage","assistant_daily_usage","assistant_account_profession_usage","assistant_metric_buckets","feedback"]]);
  report.schema = schema.rows[0]?.present === true;
} catch { report.schema = false; }
finally { if (pool) await pool.end().catch(() => undefined); }
try { report.smtp = (await checkSmtpConnectivity(process.env)).status; } catch { report.smtp = "failed"; }
try {
  const { catalog } = loadRuntimeCatalog();
  const profession = catalog.professions.find(p => p.description_9_11.trim().length > 30 && p.skills.length > 0);
  if (!profession) throw new Error("catalog_missing");
  report.catalog = true;
  const question = "Чем занимается специалист?";
  const facts = professionContext(profession, 9);
  report.rules = classifyQuestion(question, { professionName: profession.name }) === "relevant"
    && classifyQuestion("Расскажи анекдот", { professionName: profession.name }) === "out_of_domain";
  report.junior = restrictJuniorAnswer(7, "Какая зарплата?");
  if (!diagnostic.gatewayConfigured || !diagnostic.expectedModel || !diagnostic.corporateEndpoint) throw new Error("gateway_config");
  const provider = new OpenAICompatibleClient();
  const started = Date.now();
  report.gateway = "attempted";
  const result = await provider.chat([
    {role:"system",content:"Ты помощник школьника по выбранной профессии. Ответь кратко, только на основе фактов. Не выдумывай факты, цифры и организации, не вставляй ссылки. Факты: "+JSON.stringify(facts)},
    {role:"user",content:question},
  ], {timeoutMs:25000, deadlineAt:started+25000, maxAttempts:1, temperature:0.2, maxTokens:450});
  report.generationMs = Date.now()-started;
  if (!result.text.trim() || (result.finishReason && result.finishReason !== "stop")) throw new Error("generation_invalid");
  report.gateway = "success";
  report.verifier = "attempted";
  const guardStarted = Date.now();
  const guarded = await collectAssistantMetrics(() => verifyAssistantAnswer({question, grade:9, facts, history:[]},result.text,guardStarted+12000,provider));
  report.guardMs = Date.now()-guardStarted;
  if (guarded.result.trim()) report.verifier = "approved";
  const guardCost=guarded.metrics["assistant.gateway.reported_cost_usd"];
  if (typeof result.providerCostUsd==="number" && Number.isFinite(result.providerCostUsd) && typeof guardCost==="number" && Number.isFinite(guardCost)) report.reportedCostUsd = result.providerCostUsd + guardCost;
} catch {
  if (report.gateway === "attempted") report.gateway = "failed";
  if (report.verifier === "attempted") report.verifier = "failed";
}
console.info("WORKSHOP_RELEASE_PROBE", JSON.stringify(report));
// A failed probe is a failed acceptance, not an instruction to disable unrelated services.
if (!report.schema || !report.catalog || !report.rules || !report.junior || report.gateway !== "success" || report.verifier !== "approved") process.exitCode = 1;
