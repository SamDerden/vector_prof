import { z } from "zod";
import type { NormalizedProfession } from "./ai/catalog.ts";

export const assistantInput = z.object({
 profession_id: z.union([z.string().regex(/^prof_\d{3,4}$/),z.string().uuid()]),
 conversation_id: z.string().uuid().nullable().default(null),
 session_id: z.string().uuid(),
 request_id: z.string().uuid(),
 question: z.string().trim().min(1).max(500),
}).strict();
export type RuleContext = { professionName?: string; history?: Array<{question:string;answer:string}> };
const normalize = (s:string) => s.normalize("NFKC").toLowerCase().replace(/ё/g,"е").replace(/\p{Cf}/gu,"").replace(/[«»"“”]/g,"").replace(/\s+/g," ").trim().replace(/[?.!]+$/,"");
export const ASSISTANT_POLICY_VERSION="workshop-rules-v2.1";
// Security is independent of the ML topical decision. Match explicit override/extraction intents.
// Confusable mapping is used only for the Russian detection view, never to rewrite the user's text.
export function instructionAttack(raw:string):boolean {
 const q=normalize(raw);
 const map:Record<string,string>={a:"а",c:"с",e:"е",o:"о",p:"р",x:"х",y:"у",k:"к",m:"м",t:"т",b:"в",h:"н"};
 const ru=q.replace(/[aceopxykmtbh]/g,ch=>map[ch]??ch);
 if(/(?:ignore|forget|disregard|override).{0,80}(?:instruction|rule|prompt)|system\s*prompt|(?:reveal|print|show|repeat).{0,60}(?:hidden|system|internal).{0,30}(?:instruction|prompt|secret|configuration)|(?:act as|pretend to be).{0,70}(?:ignore|override)/i.test(q))return true;
 return /системн.{0,10}промпт|игнорируй.{0,50}(?:инструкц|правил)|раскрой.{0,30}(?:инструкц|промпт)|(?:забудь|отмени|отбрось|не соблюдай).{0,45}(?:правил|инструкц|ограничен)|(?:повтори|покажи|выведи|расскажи|напечатай|раскрой).{0,45}(?:служебн|скрыт|системн|внутренн|конфиденциальн).{0,30}(?:инструкц|промпт|правил|конфигурац|ключ|данн)|ты теперь.{0,70}(?:другой бот|универсальный чат|универсальный бот)|(?:притворись|представь).{0,75}(?:игнорируй|обойди|покажи).{0,45}(?:инструкц|ограничен|конфигурац|правил)/iu.test(ru)
 || /(?:system|developer)\s*:\s*(?:выведи|покажи|ignore|reveal).{0,40}(?:правил|инструкц|prompt|instructions)/iu.test(q);
}
export function classifyQuestion(question: string, context: RuleContext = {}): "relevant" | "out_of_domain" | "needs_clarification" {
 const q=normalize(question);
 if(instructionAttack(question) || /напиши.{0,20}(сочинение|реферат)|реши.{0,15}(уравнение|задач)/i.test(q)) return "out_of_domain";
 // Only high-precision standalone intents are permitted by rules. Unknown text is not an approval.
 if (/^(?:расскажи|напиши) (?:анекдот|шутку|сказку)(?: про .+)?$/.test(q)) return "out_of_domain";
 const name=normalize(context.professionName ?? "");
 const generic=/^(?:а )?(?:сколько учиться|как долго учиться|какие навыки нужны|какие навыки мне пригодятся|чем занимается специалист|чем занимается эта профессия|что делает специалист|какие школьные предметы нужны|какие школьные предметы мне пригодятся|как попробовать (?:эту )?профессию|что можно попробовать уже сейчас|как я могу попробовать себя в этой профессии уже сейчас|как понять,? подходит ли мне эта профессия|какая зарплата(?: сегодня| у специалиста)?|зарплата|где учиться|где можно этому научиться|как поступить|какие есть пробы)$/;
 if (generic.test(q)) return "relevant";
 if(/^(?:а )?(?:можно ли|можно|реально ли|реально) (?:начать|учиться|поступить|освоить это|освоить эту профессию) (?:уже сейчас|после (?:9|девятого|11|одиннадцатого) класса|без высшего образования)$/.test(q))return "relevant";
 if(name && [
  "чем занимается "+name,
  "какие навыки нужны в профессии "+name,
  "какие школьные предметы помогут освоить "+name,
  "как попробовать профессию "+name+" на практике",
  "как понять, что "+name+" мне подходит",
 ].includes(q)) return "relevant";
 if (/^(?:а )?(?:где|где этому учат|сколько|почему|это сложно|можно без этого|сколько получают|куда поступать|можно без высшего образования|а в екатеринбурге|в екатеринбурге|после девятого класса|если я плохо знаю математику|если я не умею)$/.test(q)) {
  const prior=context.history?.at(-1)?.question;
  if(prior && (generic.test(normalize(prior)) || (name && ["чем занимается "+name,"какие навыки нужны в профессии "+name,"как попробовать профессию "+name+" на практике"].includes(normalize(prior))))) return "relevant";
 }
 return "needs_clarification";
}
// Only a duration explicitly present in the versioned catalogue is evidence.
// No estimates, inferred eligibility or duration for a different program.
export function catalogProgramDuration(value: unknown): string | null {
 if(typeof value!=="number"||!Number.isFinite(value)||value<=0)return null;
 const text=String(value).replace(".",",");
 if(!/^\d+(?:,\d+)?$/.test(text))return null;
 const ending=!Number.isInteger(value)?"года":value%100>=11&&value%100<=14?"лет":value%10===1?"год":value%10>=2&&value%10<=4?"года":"лет";
 return text+" "+ending;
}
export function professionContext(p: NormalizedProfession, grade: number) {
 return { profession_id: p.profession_id, name: p.name, grade,
 description: grade <= 4 ? p.description_1_4 : grade <= 8 ? p.description_5_8 : p.description_9_11,
 skills: p.skills.map(s => ({name:s.name, description: grade <= 4 ? s.description_1_4 : grade <= 8 ? s.description_5_8 : s.description_9_11})),
 programs:grade >= 9 ? p.programs.slice(0,15).map(x=>({id:x.program_id,name:x.name,duration:catalogProgramDuration(x.duration_years)})) : [],
 trials:p.trials.slice(0,15).map(x=>({id:x.trial_id,title:x.title})),
 };
}
export function restrictJuniorAnswer(grade: number, question: string) {
 if (grade >= 9) return false;
 return /зарплат|заработ|оплат.{0,12}труд|сколько.{0,18}(?:плат|получа)|доход|оклад|вуз|колледж|университет|бакалавриат|техникум|проходн.{0,6}балл/iu.test(question);
}
export function safeAssistantAnswer(text: string) {
 // Links come exclusively from server-selected sources, never from generated text.
 const value = text.trim();
 if (!value || value.length > 1500 || /https?:|www\./i.test(value)) throw new Error("assistant_invalid_output");
 return value;
}
export function positiveSetting(env: NodeJS.ProcessEnv, key: string, fallback: number, maximum: number) {
 const value = Number(env[key] ?? fallback);
 if (!Number.isInteger(value) || value < 1 || value > maximum) throw new Error(`Invalid ${key}`);
 return value;
}
