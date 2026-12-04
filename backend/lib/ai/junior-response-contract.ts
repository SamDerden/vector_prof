import agePolicy from "@/config/age_policy.json" with { type: "json" };
import validationPatterns from "@/config/validation_patterns.json" with { type: "json" };
import type { ValidationContext } from "./validate";

export function juniorResponseContract(context: ValidationContext) {
  const policy = agePolicy.tiers.find(tier => tier.id === "1-4");
  if (!policy) throw new Error("Missing junior age policy");
  return {
    instruction: "Приоритет правил младшего трека: не предлагай профессии, гипотезы, программы и профессиональные пробы. Только направления интересов и занятия. Не добавляй поля hypotheses, industries, path_note или activity_links. В текстовых полях не используй цифры и запрещённые слова. Короткие предложения. Используй только подтверждённые ссылки evidence_refs из соответствующего направления.",
    max_sentence_words: policy.max_sentence_words,
    min_interest_tags_if_ok: policy.min_items,
    max_interest_tags_if_ok: policy.max_items,
    forbidden_text: validationPatterns.forbidden_words_by_tier["1-4"],
    allowed_interest_evidence: Object.fromEntries(Object.entries(context.juniorInterestRefs ?? {}).map(([id, refs]) => [id, [...refs]])),
    allowed_activity_ids: [...(context.activityTypes ?? [])],
  };
}
