// Optional restricted demonstration scope; authorization is based on the verified
// account returned by requireAccount, never on a caller-supplied header or ID.
// No public production release through the demo switch.
export function assistantAccessAllowed(accountId: string | null, env: NodeJS.ProcessEnv = process.env): boolean {
  const scope = env.ASSISTANT_ACCESS_SCOPE;
  if (scope === "demo") {
    const ids = (env.ASSISTANT_DEMO_ACCOUNT_IDS ?? "").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
    return env.ASSISTANT_OOD_MODE === "rules" &&
      env.ASSISTANT_EXTERNAL_SEARCH === "false" &&
      env.ASSISTANT_GUARD_APPROVED === "true" &&
      Boolean(accountId && ids.length && ids.every(x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(x)) && ids.includes(accountId.toLowerCase()));
  }
  if (scope === "public") return env.ASSISTANT_GUARD_APPROVED === "true";
  // Unspecified production scope fails closed; isolated test stands preserve their existing API.
  return scope === undefined && env.NODE_ENV !== "production";
}
