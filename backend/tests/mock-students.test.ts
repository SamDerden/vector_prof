import assert from "node:assert/strict";
import { test } from "node:test";

import { inspectAllMockStudents, toDiagnosticAnswers } from "../lib/mock-students.ts";
import { diagnosticSchema } from "../lib/schemas.ts";

test("all 15 mock students map to the diagnostic API payload", () => {
  const report = inspectAllMockStudents();
  assert.equal(report.length, 15);
  for (const item of report) {
    assert.equal(item.compatible, true, JSON.stringify(item.issues));
    assert.equal(item.hasClarificationAnswers, false);
    assert.ok(item.answerCount >= 13);
  }
});

test("mock student answers keep source values and do not invent clarifications", () => {
  const report = inspectAllMockStudents();
  const first = report[0];
  const parsed = diagnosticSchema.parse({
    sessionId: "11111111-1111-4111-8111-000000000001",
    answers: toDiagnosticAnswers({
      student_id: first.studentId,
      grade: first.grade,
      city: "Екатеринбург",
      questionnaire_name: first.questionnaireName,
      answers: {
        elementary_q1_subjects: ["Окружающий мир", "Изобразительное искусство"],
      },
    }),
  });
  assert.deepEqual(parsed.answers[0].answer, [
    "Окружающий мир",
    "Изобразительное искусство",
  ]);
  assert.equal(parsed.clarificationAnswers, undefined);
});

test("every demo answer displays the original questionnaire wording even when IDs overlap across grades", async () => {
  const { GET } = await import("../app/api/demo/students/route.ts");
  const { getBiletQuestionnaires, getMockStudents, lookupQuestionText } = await import("../lib/catalog-data.ts");
  assert.equal(lookupQuestionText("bilet_q26_masterclass", "unknown version"), null);
  const { data } = await (await GET()).json();
  assert.equal(new Set(data.map((student: { studentId: number }) => student.studentId)).size, 15);
  for (const student of getMockStudents()) {
    const row = data.find((item: { studentId: number }) => item.studentId === student.student_id);
    assert.ok(row);
    const original = getBiletQuestionnaires().find(q => q.questionnaire_name === student.questionnaire_name.trim());
    assert.ok(original);
    const labels = new Map(original.blocks.flatMap(b => b.questions).map(q => [q.id, q.text]));
    assert.equal(row.answers.length, Object.keys(student.answers).length);
    for (const answer of row.answers) {
      assert.equal(answer.question, labels.get(answer.questionId), "grade " + student.grade + ", " + answer.questionId);
      assert.deepEqual(answer.answer, student.answers[answer.questionId]);
    }
  }
});
