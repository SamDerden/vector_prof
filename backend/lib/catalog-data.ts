import { readFileSync } from "node:fs";
import path from "node:path";

import { loadRuntimeCatalog } from "./runtime-catalog.ts";

export type ClarificationOption = {
  value: string;
  label: string;
  allow_custom_text?: boolean;
  exclusive_with?: string[];
};

export type ClarificationQuestion = {
  question_id: string;
  text: string;
  type: "single_choice" | "multi_choice" | string;
  max_selections?: number;
  options: ClarificationOption[];
};

export type BiletQuestion = {
  id: string;
  text: string;
  options?: string[];
};

export type BiletQuestionnaire = {
  school_grades?: number[];
  provisional?: boolean;
  questionnaire_name: string;
  note?: string;
  blocks: Array<{
    block_name: string;
    instruction?: string;
    questions: BiletQuestion[];
  }>;
};

export type MockStudent = {
  student_id: number;
  grade: number;
  city: string;
  questionnaire_name: string;
  answers: Record<string, unknown>;
};

export type GraphProgram = {
  program_id: string;
  name: string;
  organization: string;
  level: string;
  fit_level?: string;
};

export type GraphProfession = {
  profession_id: string;
  name: string;
  industry?: string;
  description_for_kid?: string;
  riasec_profile?: Record<string, number>;
  education_programs?: GraphProgram[];
  trials?: Array<{
    trial_id: string;
    title: string;
    organization?: string;
    format?: string;
    description?: string;
  }>;
};

function readJson<T>(relativePath: string): T {
  const filePath = path.join(process.cwd(), relativePath);
  return JSON.parse(readFileSync(filePath, "utf8")) as T;
}

let clarificationCache: ClarificationQuestion[] | null = null;
let primaryClarificationCache: ClarificationQuestion[] | null = null;
let questionnairesCache: BiletQuestionnaire[] | null = null;
let mockStudentsCache: MockStudent[] | null = null;
let graphCache: GraphProfession[] | null | undefined;
let questionTextByForm: Map<string, Map<string, string>> | null = null;
let questionTextCache: Map<string, string> | null = null;

export function getClarificationQuestions(): ClarificationQuestion[] {
  if (!clarificationCache) {
    const data = readJson<{ agent_clarification_questions: ClarificationQuestion[] }>(
      "data/agent_clarification.json"
    );
    clarificationCache = data.agent_clarification_questions ?? [];
  }
  return clarificationCache;
}

export function getPrimaryClarificationQuestions(): ClarificationQuestion[] {
  if (!primaryClarificationCache) {
    const data = readJson<{ agent_clarification_questions: ClarificationQuestion[] }>(
      "data/agent_clarification_1-4.json"
    );
    const adultById = new Map(getClarificationQuestions().map(question => [question.question_id, question]));
    primaryClarificationCache = (data.agent_clarification_questions ?? []).map(question => {
      const adult = adultById.get(question.question_id);
      return {
        ...question,
        options: question.options.map(option => {
          const adultOption = adult?.options.find(item => item.value === option.value);
          return { ...option, ...(adultOption?.exclusive_with ? { exclusive_with: adultOption.exclusive_with } : {}) };
        }),
      };
    });
  }
  return primaryClarificationCache;
}

// A published form must remain uniquely identifiable after later replacements.
// Structural validation cannot grant methodological approval.
export function validateQuestionnaireSources(forms: BiletQuestionnaire[]): void {
  const names = new Set<string>();
  const grades = new Set<number>();
  for (const form of forms) {
    const name = form.questionnaire_name.trim();
    if (!name || names.has(name)) throw new Error("Missing or duplicate questionnaire name");
    names.add(name);
    if (form.provisional !== false) continue;
    if (!form.school_grades?.length) throw new Error("Missing approved questionnaire grades");
    for (const grade of form.school_grades) {
      if (!Number.isInteger(grade) || grade < 1 || grade > 11 || grades.has(grade)) {
        throw new Error("Invalid or duplicate approved questionnaire grade");
      }
      grades.add(grade);
    }
    const ids = new Set<string>();
    const questions = form.blocks.flatMap(block => block.questions);
    if (!questions.length || questions.length > 100) throw new Error("Invalid questionnaire length");
    for (const q of questions) {
      if (!q.id || q.id !== q.id.trim() || q.id.length > 100 || ids.has(q.id) || !q.text.trim()) {
        throw new Error("Invalid question or duplicate question ID");
      }
      ids.add(q.id);
      if (q.options !== undefined) {
        if (!Array.isArray(q.options)) throw new Error("Invalid answer options");
        const values = q.options.map(value => value.trim());
        if (values.some(value => !value || value.length > 500) || new Set(values).size !== values.length) {
          throw new Error("Invalid answer options");
        }
      }
    }
  }
}

export function getBiletQuestionnaires(): BiletQuestionnaire[] {
  if (!questionnairesCache) {
    const data = readJson<{ questionnaires: BiletQuestionnaire[] }>(
      "data/bilet_questions_master.json"
    );
    validateQuestionnaireSources(data.questionnaires);
    questionnairesCache = data.questionnaires;
  }
  return questionnairesCache;
}

export function getMockStudents(): MockStudent[] {
  if (!mockStudentsCache) {
    mockStudentsCache = readJson<MockStudent[]>("data/mock_students_data.json");
  }
  return mockStudentsCache;
}

export function getNavigatorGraph(): GraphProfession[] | null {
  if (graphCache !== undefined) {
    return graphCache;
  }

  try {
    const runtime = loadRuntimeCatalog();
    graphCache = runtime.catalog.professions.map((profession) => ({
      profession_id: profession.profession_id,
      name: profession.name,
      industry: profession.industry_name,
      description_for_kid: profession.what_kid_does,
      riasec_profile: profession.riasec_profile ?? undefined,
      education_programs: profession.programs.map((program) => ({
        program_id: program.program_id,
        name: program.name,
        organization: program.organization_name ?? program.organization?.name ?? "",
        level: program.level ?? "",
        fit_level: program.fit_level ?? undefined,
      })),
      trials: profession.trials.map((trial) => ({
        trial_id: trial.trial_id,
        title: trial.title,
        organization: trial.organization_name ?? trial.organization?.name,
        format: trial.format,
        description: trial.description_1_4,
      })),
    }));
  } catch {
    graphCache = null;
  }

  return graphCache;
}

export function lookupQuestionText(questionId: string, questionnaireName?: string): string | null {
  if (questionnaireName !== undefined) {
    // IDs repeat across grades. An unknown source must never fall back to another grade.
    questionTextByForm ??= new Map(getBiletQuestionnaires().map(form => [
      form.questionnaire_name.trim(),
      new Map(form.blocks.flatMap(block => block.questions).map(q => [q.id, q.text])),
    ]));
    return questionTextByForm.get(questionnaireName.trim())?.get(questionId) ?? null;
  }
  if (!questionTextCache) {
    questionTextCache = new Map();

    for (const question of getClarificationQuestions()) {
      questionTextCache.set(question.question_id, question.text);
    }

    for (const questionnaire of getBiletQuestionnaires()) {
      for (const block of questionnaire.blocks) {
        for (const question of block.questions) {
          questionTextCache.set(question.id, question.text);
        }
      }
    }
  }

  return questionTextCache.get(questionId) ?? null;
}

export function questionnaireForGrade(grade: number, questionnaires = getBiletQuestionnaires()): BiletQuestionnaire | null {
  const tagged = questionnaires.filter(item => item.school_grades?.includes(grade));
  const approved = tagged.filter(item => item.provisional === false);
  if (approved.length > 1) throw new Error(`Multiple approved questionnaires for grade ${grade}`);
  if (approved[0]) return approved[0];
  const provisional = tagged.find(item => item.provisional === true);
  if (provisional) return provisional;
  if (grade >= 1 && grade <= 5) {
    return (
      questionnaires.find((item) => /1-5 класс/.test(item.questionnaire_name)) ??
      null
    );
  }

  const exact = questionnaires.find((item) =>
    new RegExp(`${grade}\\s*класс`).test(item.questionnaire_name)
  );
  return exact ?? null;
}

export function graphProfessionByExternalId(externalId: string) {
  return getNavigatorGraph()?.find((item) => item.profession_id === externalId);
}
