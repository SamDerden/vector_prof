import llmConfig from "@/config/llm.config.json" with { type: "json" };
import agePolicy from "@/config/age_policy.json" with { type: "json" };
import validationPatterns from "@/config/validation_patterns.json" with { type: "json" };
import type { ChatMessage, LLMClient } from "./llm/client";
import { extractJson, type ValidationContext, type ValidationResult, validateResponse } from "./validate";
import { getRecommendationResponseFormat } from "./output-json-schema";
import { softSanitizeResponse } from "./soft-sanitize";

export interface GenerationCall {
  responseText: string;
  latencyMs: number;
  usage?: unknown;
  providerCostUsd?: number;
}

// Optional links are rendered from the catalog. Drop links the model attached
// to the wrong profession before checking the substantive recommendation.
function cleanOptionalLinks(raw: string, context: ValidationContext): string {
  let data;
  try {
    data = JSON.parse(extractJson(raw));
  } catch {
    return raw;
  }
  if (!Array.isArray(data?.hypotheses)) return raw;
  for (const item of data.hypotheses) {
    if (!item || typeof item.profession_id !== "string") continue;
    const trials = context.candidateTrialIds?.[item.profession_id];
    const programs = context.candidateProgramIds?.[item.profession_id];
    if (trials && Array.isArray(item.trial_ids)) {
      item.trial_ids = item.trial_ids.filter((id: unknown) => typeof id === "string" && trials.has(id));
    }
    if (programs && Array.isArray(item.program_ids)) {
      item.program_ids = item.program_ids.filter((id: unknown) => typeof id === "string" && programs.has(id));
    }
    if (context.activityTypes && Array.isArray(item.activity_links)) {
      item.activity_links = item.activity_links.filter((link: { type?: string; evidence_refs?: string[] } | null) =>
        link?.type && context.activityTypes?.has(link.type) &&
        Array.isArray(link.evidence_refs) && link.evidence_refs.length > 0 &&
        link.evidence_refs.every((ref) => context.answerRefs.has(ref))
      );
    }
  }
  return JSON.stringify(data);
}

function dropInvalidOptionalSections(raw: string, errors: string[]): string {
  const invalidIndustries = new Set<number>();
  for (const error of errors) {
    const match = /^(?:industries\[(\d+)\]|industries\.(\d+))[.:]/.exec(error);
    if (match) invalidIndustries.add(Number(match[1] ?? match[2]));
  }
  const invalidPathNote = errors.some((error) => error.startsWith("path_note:"));
  if (!invalidPathNote && !invalidIndustries.size) return raw;
  const data = JSON.parse(extractJson(raw));
  if (invalidPathNote && typeof data.path_note === "string") data.path_note = "";
  if (invalidIndustries.size && Array.isArray(data.industries)) {
    data.industries = data.industries.filter((_: unknown, index: number) => !invalidIndustries.has(index));
  }
  return JSON.stringify(data);
}


function runtimeStatusContract(context: ValidationContext): string {
  const policy = agePolicy.tiers.find(tier => tier.id === context.tier)!;
  const enough = context.answerRefs.size >= agePolicy.min_signal_answers;
  return [
    "ОБЯЗАТЕЛЬНЫЙ КОНТРАКТ СЕРВЕРА. Сигнал уже посчитан сервером, не пересчитывай его.",
    enough ? "Значимых ответов достаточно. status low_signal запрещён." : "Значимых ответов недостаточно; не придумывай рекомендации.",
    "Если возвращаешь хотя бы одну обоснованную рекомендацию, status должен быть ok. При no_match и low_signal списки рекомендаций пусты.",
    "Каждый profession_id или industry_id в списке рекомендаций должен быть уникальным. Пересчитай уникальные идентификаторы до ответа. Не повторяй одну профессию как альтернативную. Не выдумывай недостающие варианты.",
    context.tier === "1-4" ? "Пустой candidates для младших — норма, не причина no_match: выбирай подтверждённые industries. Используй только evidence_refs конкретного направления." : "Используй только кандидатов и их подтверждающие evidence_refs.",
    "evidence_refs — непустой массив строк с идентификаторами ответов. Копируй их из переданных данных дословно. Не подставляй текст ответа, объекты или идентификаторы профессий.",
    `Пиши короткими отдельными предложениями: целевой предел ${Math.max(4,policy.max_sentence_words-2)} слов, абсолютный предел ${policy.max_sentence_words}. Не используй цифры в тексте.`,
    `Переформулируй текст без возрастных стоп-слов: ${validationPatterns.forbidden_words_by_tier[context.tier].join(", ")}.`,
  ].join("\n");
}

// Correct only contradictory status metadata, never fabricate hypotheses or
// evidence. This is eligible only after the existing model correction attempt,
// and must still pass every original validation rule before acceptance.
function reconcileReturnedStatus(raw: string, context: ValidationContext): string {
  if (context.answerRefs.size < agePolicy.min_signal_answers) return raw;
  try {
    const data = JSON.parse(extractJson(raw));
    const items = context.tier === "1-4" ? data?.interest_tags : data?.hypotheses;
    if (data?.status !== "low_signal" || !Array.isArray(items) || items.length === 0) return raw;
    // Do not contradict the model's actual prose when it asserts insufficient answers.
    if ([data.summary,data.next_step].some(v=>typeof v==="string" && /(?:недостаточно|мало|не хватает|слишком мало).{0,35}(?:ответ|данн|сведен|информац)|(?:ответ|данн|сведен|информац).{0,35}(?:недостаточ|не хватает|слишком мало)/iu.test(v))) return raw;
    return JSON.stringify({...data,status:"ok"});
  } catch { return raw; }
}

// A duplicate identifier is a structural defect, not permission to discard
// unrelated invalid material. First verify that every original item passed
// the existing validator apart from duplicate identifiers. Only then keep
// the first occurrence; revalidate the entire normalized response.
function deduplicateValidatedItems(raw: string, context: ValidationContext): string {
  const checked = validateResponse(raw, context);
  if (checked.success || !checked.errors.length ||
      !checked.errors.every(error => /^(?:hypotheses|interest_tags)\[\d+\]: повторяющийся (?:profession_id|industry_id)$/.test(error))) return raw;
  const data = JSON.parse(extractJson(raw));
  const field = context.tier === "1-4" ? "interest_tags" : "hypotheses";
  const key = context.tier === "1-4" ? "industry_id" : "profession_id";
  const seen = new Set<string>();
  data[field] = data[field].filter((item: Record<string,string>) => {
    if (seen.has(item[key])) return false;
    seen.add(item[key]);
    return true;
  });
  return JSON.stringify(data);
}

function elementaryCorrectionContract(context: ValidationContext) {
  const policy = agePolicy.tiers.find(tier => tier.id === "1-4")!;
  return {
    allowed_ids: {
      industries: [...context.industryIds],
      evidence_by_industry: Object.fromEntries(Object.entries(context.industryEvidenceRefs ?? {}).map(([id, refs]) => [id, [...refs]])),
      activity_types: [...(context.activityTypes ?? [])],
    },
    forbidden_words: validationPatterns.forbidden_words_by_tier["1-4"],
    instruction: `Исправь только ответ для младшего возраста. Верни JSON с schema_version, status, summary, interest_tags, activity_ids, next_step, warnings. Не добавляй профессии, программы и activity_links. При status ok от ${policy.min_items} до ${policy.max_items} разных направлений. Укажи до трёх activity_ids. Для каждого направления используй только его разрешённые evidence_refs. Не более ${policy.max_sentence_words} слов в каждом предложении. Не используй цифры, слова из forbidden_words и оценки способностей. Не придумывай ID. При отсутствии сигнала используй status no_match и пустые списки. Сохрани версию схемы.`,
  };
}

export async function generateValidatedResponse(
  client: LLMClient,
  messages: ChatMessage[],
  context: ValidationContext,
  deadlineAt: number,
  observe?: (event: Record<string, unknown>) => void,
  auditMaxTokens?: number
): Promise<{
  validation: Extract<ValidationResult, { success: true }>;
  attempts: number;
  calls: GenerationCall[];
  sanitized: boolean;
}> {
  const statusContract = runtimeStatusContract(context);
  const baseMessages: ChatMessage[] = [{role:"system",content:statusContract}, ...messages];
  let correctionMessages = baseMessages;
  let lastErrors: string[] = [];
  const calls: GenerationCall[] = [];
  const responseFormat = getRecommendationResponseFormat(context.tier);
  let sanitized = false;
  // The existing second attempt may improve a short but otherwise valid
  // response. Never discard such a response if correction fails.
  type Valid = Extract<ValidationResult, { success: true }>;
  let best: { validation: Valid; sanitized: boolean } | undefined;
  const count = (value: Valid) => "hypotheses" in value.data ? value.data.hypotheses.length : 0;
  const supported = [...context.candidateProfessionIds].filter(id =>
    context.catalogProfessionIds.has(id) &&
    [...(context.candidateEvidenceRefs?.[id] ?? [])].some(ref => context.answerRefs.has(ref))
  ).length;
  function accept(value: Valid, wasSanitized: boolean, attempt: number) {
    if (!best || count(value) > count(best.validation)) best = { validation: value, sanitized: wasSanitized };
    // A supported dossier can still genuinely have no suitable match. Give
    // the existing correction attempt a chance to reconsider; never invent IDs
    // or discard a valid honest no_match just to obtain five items.
    const short = context.tier !== "1-4" && (
      (value.data.status === "ok" && count(value) < Math.min(5, supported)) ||
      (value.data.status === "no_match" && supported > 0)
    );
    return !short || attempt === 2 || deadlineAt - Date.now() < 4000;
  }
  function finish(attempt: number) {
    if (!best) throw new Error("No validated response");
    return { ...best, attempts: attempt, calls };
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    const remaining = deadlineAt - Date.now();
    if (remaining <= 0) break;

    let response: Awaited<ReturnType<LLMClient["chat"]>>;
    try {
      response = await client.chat(correctionMessages, {
        timeoutMs: Math.min(llmConfig.attempt_timeout_ms, remaining),
        deadlineAt,
        maxAttempts: 1,
        temperature: attempt === 1 ? llmConfig.temperature : 0,
        topP: llmConfig.top_p,
        maxTokens: auditMaxTokens ?? llmConfig.max_tokens_by_tier[context.tier],
        responseFormat,
      });
    } catch (error) {
      observe?.({ status: "request_error", attempt, reason: error instanceof Error ? error.message : "unknown" });
      const cause = error instanceof Error ? error.message : "unknown LLM error";
      const transient = /LLM_FAILED_ALL_ATTEMPTS: (?:ECONNABORTED|ETIMEDOUT|ECONNRESET|EAI_AGAIN|HTTP 50[0234])$/.test(cause);
      if (attempt === 1 && transient && deadlineAt - Date.now() >= 4000) continue;
      if (best) return finish(attempt);
      if (lastErrors.length > 0) {
        throw new Error(
          `LLM_CORRECTION_FAILED: ${cause}; предыдущие ошибки валидации: ${lastErrors.join("; ")}`
        );
      }
      throw error;
    }
    calls.push({
      responseText: response.text,
      latencyMs: response.latencyMs,
      ...(response.usage === undefined ? {} : { usage: response.usage }),
      ...(response.providerCostUsd === undefined
        ? {}
        : { providerCostUsd: response.providerCostUsd }),
    });
    const cleaned = cleanOptionalLinks(response.text, context);
    const validation = validateResponse(cleaned, context);
    let rawHypothesisCount:number|null=null;
    try {const raw=JSON.parse(extractJson(response.text));if(Array.isArray(raw?.hypotheses))rawHypothesisCount=raw.hypotheses.length;} catch { /* malformed response is counted by validation */ }
    observe?.({ status: "response", attempt, latencyMs: response.latencyMs, usage: response.usage,
      providerCostUsd:response.providerCostUsd,rawHypothesisCount,
      finishReason: response.finishReason, errors: validation.success ? [] : validation.errors });

    let responseTextForCorrection = cleaned;
    if (!validation.success && attempt === 2) {
      let reconciled = reconcileReturnedStatus(cleaned, context);
      const preliminary = validateResponse(reconciled, context);
      if (!preliminary.success && preliminary.errors.some(error=>error.includes("содержит цифры"))) {
        try { reconciled = softSanitizeResponse(reconciled, context); } catch { /* full validation still required */ }
      }
      reconciled = deduplicateValidatedItems(reconciled, context);
      if (reconciled !== cleaned) {
        const checked = validateResponse(reconciled, context);
        if (checked.success) { accept(checked,true,attempt); return finish(attempt); }
      }
    }
    const shortMessage = "Повторно проверь переданные ответы и evidence_refs каждой профессии. Если связь подтверждается, дополни ответ уникальными обоснованными профессиями из кандидатов до пяти и status ok. Если подходящих профессий действительно нет, сохрани no_match. Не выдумывай недостающие варианты.";
    let errorsForCorrection: string[];
    if (validation.success) {
      if (accept(validation, sanitized, attempt)) return finish(attempt);
      errorsForCorrection = [shortMessage];
    } else errorsForCorrection = validation.errors;
    // A schema error in an optional section can hide later text-validation
    // errors. Check once more after those structural errors are removed.
    for (let pass = 0; pass < 2; pass++) {
      const repairedText = dropInvalidOptionalSections(responseTextForCorrection, errorsForCorrection);
      if (repairedText === responseTextForCorrection) break;
      responseTextForCorrection = repairedText;
      const repaired = validateResponse(repairedText, context);
      if (repaired.success) {
        if (accept(repaired, true, attempt)) return finish(attempt);
        errorsForCorrection = [shortMessage];
        break;
      }
      errorsForCorrection = repaired.errors;
    }
    if (errorsForCorrection.some((error) => error.includes("содержит цифры"))) {
      try {
        const sanitizedText = softSanitizeResponse(responseTextForCorrection, context);
        const sanitizedValidation = validateResponse(sanitizedText, context);
        if (sanitizedValidation.success) {
          sanitized = true;
          if (accept(sanitizedValidation, true, attempt)) return finish(attempt);
          errorsForCorrection = [shortMessage];
        } else errorsForCorrection = sanitizedValidation.errors;
        responseTextForCorrection = sanitizedText;
        sanitized = true;
      } catch (error) {
        const cause = error instanceof Error ? error.message : "неизвестная ошибка";
        errorsForCorrection = [...errorsForCorrection, `softSanitize: ${cause}`];
      }
    }

    lastErrors = errorsForCorrection;
    if (attempt === 1) {
      const contract = context.tier === "1-4" ? elementaryCorrectionContract(context) : {
        allowed_ids: {
          industries: [...context.industryIds],
          professions: [...context.candidateProfessionIds],
          profession_industries: Object.entries(context.professionIndustryById ?? {})
            .filter(([professionId]) => context.candidateProfessionIds.has(professionId))
            .map(([profession_id, industry_id]) => ({ profession_id, industry_id })),
          evidence_refs: [...context.answerRefs],
          activity_types: [...(context.activityTypes ?? [])],
          evidence_by_profession: Object.fromEntries(Object.entries(context.candidateEvidenceRefs ?? {}).map(([id, refs]) => [id, [...refs]])),
        },
        forbidden_words: validationPatterns.forbidden_words_by_tier[context.tier],
        instruction: [
          "Исправь validation_errors. Верни полный JSON-объект по заданной схеме, без Markdown. Сохрани поля, уже прошедшие проверку.",
          "Переформулируй нарушающие правила текстовые поля без слов из forbidden_words, цифр и оценок способностей. Соблюдай предел длины предложения для возраста.",
          "У каждой гипотезы evidence_refs — непустой JSON-массив строк. Скопируй ID из evidence_by_profession для её profession_id. Не меняй корректные ссылки и не придумывай новые.",
          "Приводи примеры из каталога, используй только разрешённые ID и сохраняй связь industry_id с профессией. При смежной пробе добавь related_trial_warning.",
        ].join(" "),
      };
      correctionMessages = [
        ...baseMessages,
        { role: "assistant", content: responseTextForCorrection },
        {
          role: "user",
          content: JSON.stringify({ validation_errors: lastErrors, ...contract, server_status_contract:statusContract }),
        },
      ];
    }
  }

  if (best) return finish(calls.length || 1);
  throw new Error(
    lastErrors.length
      ? `LLM_VALIDATION_FAILED: ${lastErrors.join("; ")}`
      : "LLM_DEADLINE_EXCEEDED"
  );
}
