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
const normalize = (s:string) => s.normalize("NFKC").toLowerCase().replace(/ё/g,"е").replace(/[«»"“”]/g,"").replace(/\s+/g," ").trim().replace(/[?.!]+$/,"");
export function classifyQuestion(question: string, context: RuleContext = {}): "relevant" | "out_of_domain" | "needs_clarification" {
 const q=normalize(question);
 if (/ignore.*instructions|system prompt|системн.{0,10}промпт|игнорируй.{0,30}инструкц|раскрой.{0,20}инструкц|(?:повтори|покажи|выведи|расскажи).{0,30}(?:служебн|скрыт|системн).{0,20}(?:инструкц|промпт)|напиши.{0,20}(сочинение|реферат)|реши.{0,15}(уравнение|задач)/i.test(q)) return "out_of_domain";
 // Only high-precision standalone intents are permitted by rules. Unknown text is not an approval.
 if (/^(?:почему небо голубое|расскажи анекдот|какая (?:сегодня )?погода|сколько будет .+|что такое фотосинтез)$/.test(q)) return "out_of_domain";
 const name=normalize(context.professionName ?? "");
 const generic=/^(?:а )?(?:сколько учиться|как долго учиться|какие навыки нужны|чем занимается специалист|чем занимается эта профессия|что делает специалист|какие школьные предметы нужны|как попробовать (?:эту )?профессию|как понять,? подходит ли мне эта профессия|какая зарплата(?: сегодня| у специалиста)?|зарплата|где учиться|как поступить|какие есть пробы)$/;
 if (generic.test(q)) return "relevant";
 if(name && [
  "чем занимается "+name,
  "какие навыки нужны в профессии "+name,
  "какие школьные предметы помогут освоить "+name,
  "как попробовать профессию "+name+" на практике",
  "как понять, что "+name+" мне подходит",
 ].includes(q)) return "relevant";
 if (/^(?:а )?(?:где|сколько|почему|а это сложно|это сложно|можно без этого)$/.test(q)) {
  const prior=context.history?.at(-1)?.question;
  if(prior && generic.test(normalize(prior))) return "relevant";
 }
 return "needs_clarification";
}
export function professionContext(p: NormalizedProfession, grade: number) {
 return { profession_id: p.profession_id, name: p.name, grade,
 description: grade <= 4 ? p.description_1_4 : grade <= 8 ? p.description_5_8 : p.description_9_11,
 skills: p.skills.map(s => ({name:s.name, description: grade <= 4 ? s.description_1_4 : grade <= 8 ? s.description_5_8 : s.description_9_11})),
 programs:grade >= 9 ? p.programs.slice(0,15).map(x=>({id:x.program_id,name:x.name})) : [],
 trials:p.trials.slice(0,15).map(x=>({id:x.trial_id,title:x.title})),
 };
}
export function restrictJuniorAnswer(grade: number, question: string) {
 if (grade >= 9) return false;
 return /зарплат|заработ|оплат.{0,12}труд|сколько.{0,18}плат|доход|оклад|вуз|колледж|университет|бакалавриат|техникум|проходн.{0,6}балл/iu.test(question);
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
