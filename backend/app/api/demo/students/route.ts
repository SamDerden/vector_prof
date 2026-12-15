import { NextResponse } from "next/server";
import { getBiletQuestionnaires, getMockStudents } from "@/lib/catalog-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  // IDs repeat across grades. Keep a demo tied to its source, even if a new
  // questionnaire is published for this grade after the demo was created.
  const forms = new Map(getBiletQuestionnaires().map(form => [
    form.questionnaire_name.trim(),
    new Map(form.blocks.flatMap(block => block.questions).map(q => [q.id, q.text])),
  ]));
  const students = getMockStudents().map(student => {
    const labels = forms.get(student.questionnaire_name.trim());
    return {
      studentId: student.student_id,
      grade: student.grade,
      city: student.city,
      questionnaireName: student.questionnaire_name,
      answers: Object.entries(student.answers).map(([questionId, answer]) => ({
        questionId, answer, question: labels?.get(questionId) ?? questionId,
      })),
    };
  });
  return NextResponse.json({ data: students, count: students.length }, { headers: { "Cache-Control": "no-store" } });
}
