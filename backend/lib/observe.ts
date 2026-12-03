import { AsyncLocalStorage } from "node:async_hooks";
const SENSITIVE_KEY = /answer|comment|prompt|secret|token|password|authorization|cookie|api[-_]?key|proof|snapshot|body|input|dossier|text/i;
const SECRET_VALUE = /bearer\s+[a-z0-9._~+/-]+=*/i;

export type LogFields = Record<string, unknown>;

const metrics = new Map<string, number>();
const assistantScope=new AsyncLocalStorage<Map<string,number>>();
function addMetric(name:string,value:number) {
 if(!Number.isFinite(value)||value<0)return;
 metrics.set(name,(metrics.get(name)??0)+value);
 const current=assistantScope.getStore();
 if(current && name.startsWith("assistant."))current.set(name,(current.get(name)??0)+value);
}
export async function collectAssistantMetrics<T>(run:()=>Promise<T>) {
 const local=new Map<string,number>();
 const result=await assistantScope.run(local,run);
 return {result,metrics:Object.fromEntries(local)};
}
export function recordAssistantCost(value:unknown) {
 if(typeof value==="number"&&Number.isFinite(value)&&value>=0&&value<=100){addMetric("assistant.gateway.reported_cost_usd",value);countMetric("assistant.gateway.cost_reported");}
 else countMetric("assistant.gateway.cost_unreported");
}

export function countMetric(name: string): void {
  if (!/^[a-z0-9_.:-]{1,64}$/i.test(name)) return;
  addMetric(name,1);
}

// Fixed buckets; no per-user, per-question or unbounded model-version labels.
export function observeDuration(name:string,ms:number):void {
 if(!/^assistant\.(ood|guard|generation|total)$/.test(name)||!Number.isFinite(ms)||ms<0)return;
 countMetric(name+".duration.count");
 addMetric(name+".duration.sum_ms",ms);
 for(const bound of [5,10,25,50,100,200,500,1000,2500,5000,10000,30000,60000])if(ms<=bound)countMetric(name+".le_"+bound);
}
export function readMetrics(): Record<string, number> {
  return Object.fromEntries(metrics);
}

export function resetMetrics(): void {
  metrics.clear();
}

export function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncated]";
  if (typeof value === "string") {
    if (SECRET_VALUE.test(value)) return "[redacted]";
    return value.length > 160 ? `${value.slice(0, 24)}…` : value;
  }
  if (typeof value === "number" || typeof value === "boolean" || value == null) return value;
  if (Array.isArray(value)) return value.slice(0, 8).map((item) => redact(item, depth + 1));
  if (typeof value === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (SENSITIVE_KEY.test(key)) {
        output[key] = "[redacted]";
        continue;
      }
      output[key] = redact(item, depth + 1);
    }
    return output;
  }
  return "[redacted]";
}

export function logEvent(event: string, fields: LogFields = {}): void {
  const payload = {
    ts: new Date().toISOString(),
    event,
    ...(redact(fields) as LogFields),
  };
  console.log(JSON.stringify(payload));
}

export function errorName(error: unknown): string {
  return error instanceof Error ? error.name : "unknown";
}
