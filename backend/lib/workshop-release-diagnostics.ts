import { assistantAccessBlock } from "./assistant-access.ts";
import { readAssistantRetentionDays } from "./assistant-retention.ts";
import { readChatGateway } from "./ai/gateway-env.ts";

// Fixed operational facts only; never return environment values, account IDs, or credentials.
export function workshopReleaseDiagnostics(env: NodeJS.ProcessEnv = process.env) {
  const gateway = readChatGateway(env);
  const scope = env.ASSISTANT_ACCESS_SCOPE;
  return {
    featureEnabled: env.ASSISTANT_ENABLED === "true",
    scopeStatus: scope === "showcase" ? "showcase" : scope === "public" ? "public" : scope === "demo" ? "restricted" : "not_configured",
    publicAccessBlock: assistantAccessBlock(null, { ...env, NODE_ENV: "production" }),
    guardApproved: env.ASSISTANT_GUARD_APPROVED === "true",
    retentionValid: readAssistantRetentionDays(env.ASSISTANT_RETENTION_DAYS) !== null,
    gatewayConfigured: gateway !== null,
    expectedModel: gateway?.model === "GigaChat-3-Lightning",
    corporateEndpoint: gateway?.baseUrl === "https://litellmru.ds-hub-cf.ru",
    rulesMode: (env.ASSISTANT_OOD_MODE ?? "rules") === "rules",
    externalSearchDisabled: env.ASSISTANT_EXTERNAL_SEARCH !== "true",
  };
}
