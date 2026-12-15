import { NextResponse } from "next/server";
import { getMockStudents, lookupQuestionText } from "@/lib/catalog-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const students = getMockStudents().map(student => {
    return {
      studentId: student.student_id,
      grade: student.grade,
      city: student.city,
      questionnaireName: student.questionnaire_name,
      answers: Object.entries(student.answers).map(([questionId, answer]) => ({
        questionId, answer, question: lookupQuestionText(questionId, student.questionnaire_name) ?? questionId,
      })),
    };
  });
  return NextResponse.json({ data: students, count: students.length }, { headers: { "Cache-Control": "no-store" } });
}
