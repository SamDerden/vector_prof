import { spawnSync } from "node:child_process";
import { loadLocalEnv } from "./load-env.mjs";
import pg from "pg";

loadLocalEnv();

const corporate = "https://litellmru.ds-hub-cf.ru";
const lines = [];
const say = (key, ok, extra = "") => lines.push(`${key}=${ok ? "ok" : "blocked"} ${extra}`.trim());

function text(name) {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

function first(primary, fallback) {
  return text(primary) || text(fallback);
}

let databaseOk = false;
try {
  const url = new URL(text("DATABASE_URL"));
  const port = url.port || "5432";
  const database = url.pathname.replace(/^\//, "");
  const local = url.hostname === "127.0.0.1" && port === "55433" && database === "vector_prof_workshop_accept";
  databaseOk = local && url.username === "workshop_accept" && url.password.length > 0 && url.protocol === "postgresql:";
  say("database_target", databaseOk, `local=${local}`);
} catch {
  say("database_target", false, "parse=failed");
}

if (databaseOk) {
  const pool = new pg.Pool({ connectionString: text("DATABASE_URL"), max: 1, connectionTimeoutMillis: 5000 });
  try {
    const result = await pool.query("SELECT current_database() AS name, inet_server_addr()::text AS addr");
    const name = result.rows[0]?.name === "vector_prof_workshop_accept";
    const addr = String(result.rows[0]?.addr ?? "");
    const localAddr = addr === "" || addr.startsWith("127.") || addr.startsWith("172.") || addr.startsWith("::1");
    say("database_connection", name && localAddr, `nameOk=${name} localAddr=${localAddr}`);
    databaseOk = name && localAddr;
  } catch {
    say("database_connection", false, "connect=failed");
    databaseOk = false;
  } finally {
    await pool.end().catch(() => undefined);
  }
}

const base = first("LLM_BASE_URL", "AI_API_BASE_URL").replace(/\/+$/, "");
const key = first("LLM_API_KEY", "AI_API_KEY");
const model = first("LLM_MODEL", "AI_MODEL");
const corporateBase = base === corporate || new RegExp(`^${corporate}(?:/v1)+$`).test(base);
const keySource = text("LLM_API_KEY") ? "LLM_API_KEY" : text("AI_API_KEY") ? "AI_API_KEY" : "absent";
const modelSource = text("LLM_MODEL") ? "LLM_MODEL" : text("AI_MODEL") ? "AI_MODEL" : "absent";
say("gateway_base", corporateBase, `source=${text("LLM_BASE_URL") ? "LLM_BASE_URL" : text("AI_API_BASE_URL") ? "AI_API_BASE_URL" : "absent"} trailingV1=${/\/v1$/.test(base)}`);
say("gateway_key", key.length >= 8 && !/^bearer\s+/i.test(key), `source=${keySource} bearerPrefix=${/^bearer\s+/i.test(key)}`);
say("gateway_model", model === "GigaChat-3-Lightning", `source=${modelSource}`);
say("gateway_route", corporateBase, "chat=/chat/completions auth=Bearer");

const retention = text("ASSISTANT_RETENTION_DAYS");
const days = /^\d{1,3}$/.test(retention) ? Number(retention) : NaN;
const retentionOk = Number.isInteger(days) && days >= 1 && days <= 365;
say("retention", retentionOk);
say("ood_mode", (text("ASSISTANT_OOD_MODE") || "rules") === "rules");
say("external_search", text("ASSISTANT_EXTERNAL_SEARCH") !== "true");
say("workshop_file_closed", text("ASSISTANT_ENABLED") !== "true", `scope=${text("ASSISTANT_ACCESS_SCOPE") || "unset"} guard=${text("ASSISTANT_GUARD_APPROVED") === "true"}`);
say("node_env", text("NODE_ENV") !== "production", `production=${text("NODE_ENV") === "production"}`);
const proofBytes = Buffer.byteLength(text("SESSION_PROOF_SECRET"), "utf8");
say("session_proof", text("SESSION_PROOF_ENFORCED") === "true" && proofBytes >= 32, `enforced=${text("SESSION_PROOF_ENFORCED") === "true"} secretBytesOk=${proofBytes >= 32}`);

const gates = lines.filter((line) => !line.startsWith("workshop_file_closed="));
const ready = databaseOk && gates.every((line) => line.includes("=ok"));
console.log(lines.join("\n"));
console.log(`ready=${ready}`);
console.log("matrix=not_started");

if (!process.argv.includes("--run")) process.exit(ready ? 0 : 2);
if (!ready) {
  console.log("run_refused=preflight_blocked");
  process.exit(2);
}
const child = spawnSync(process.execPath, [
  "--experimental-strip-types",
  "--import", "./tests/register-app-alias.mjs",
  "scripts/workshop-live-matrix.ts",
  "--authorized-live",
  "--local-handlers-only",
], { stdio: "inherit", env: process.env });
process.exit(child.status ?? 1);
