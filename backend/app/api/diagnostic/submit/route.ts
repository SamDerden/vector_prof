import { NextRequest, NextResponse } from "next/server";

import { questionnaireForGrade } from "@/lib/catalog-data";
import { abuseGuard } from "@/lib/abuse-guard";
import {
  saveClarificationAnswers,
  validateClarificationAnswers,
} from "@/lib/clarification";
import { isMissingSchemaError, pool } from "@/lib/db";
import { handleError, jsonError, rateLimited } from "@/lib/http";
import { diagnosticSchema } from "@/lib/schemas";
import { requireExistingSession } from "@/lib/session";

export const runtime = "nodejs";

const requestBodySchema = diagnosticSchema.omit({
  sessionId: true,
});

export async function POST(request: NextRequest) {
  try {
    const header = await requireExistingSession(request);
    if ("error" in header) {
      const failure = header.error;
      if (!failure || failure.status === 404) {
        return jsonError("Session not found. Select a track first.", 404);
      }
      return failure;
    }

    const parsed = requestBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return handleError(parsed.error);
    }

    const { answers, clarificationAnswers } = parsed.data;
    const validSessionId = header.sessionId;
    const limited = await abuseGuard.guardWrite(validSessionId);
    if (!limited.ok) return rateLimited(limited.retryAfterMs);

    if (clarificationAnswers) {
      const clarificationErrors = validateClarificationAnswers(clarificationAnswers);
      if (clarificationErrors.length > 0) {
        return jsonError("Invalid clarification answers", 422, clarificationErrors);
      }
    }

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const result = await client.query(
        `INSERT INTO diagnostics (session_id, submitted_at)
         VALUES ($1, now())
         RETURNING id`,
        [validSessionId]
      );

      const diagnosticId = result.rows[0].id as string;

      // Resolve the form from the stored grade while it is locked. No user-supplied
      // source names and no relabelling of demos or historical rows.
      const source = await client.query(
        `SELECT p.school_grade FROM profiles p JOIN sessions s ON s.id = p.session_id
         WHERE p.session_id = $1 AND s.session_mode = 'own' FOR SHARE OF p`,
        [validSessionId]
      );
      const grade = source.rows[0]?.school_grade;
      const form = Number.isInteger(grade) ? questionnaireForGrade(grade) : null;
      const formIds = new Set(form?.blocks.flatMap(block => block.questions.map(q => q.id)));
      for (const item of answers) {
        await client.query(
          `INSERT INTO diagnostic_answers
           (diagnostic_id, question_id, answer, questionnaire)
           VALUES ($1, $2, $3::jsonb, $4)`,
          [diagnosticId, item.questionId, JSON.stringify(item.answer),
            form && formIds.has(item.questionId) ? form.questionnaire_name : null]
        );
      }

      let clarificationId: string | null = null;
      if (clarificationAnswers) {
        clarificationId = await saveClarificationAnswers(client, {
          sessionId: validSessionId,
          diagnosticId,
          answers: clarificationAnswers,
        });
      }

      await client.query("COMMIT");

      return NextResponse.json(
        {
          diagnosticId,
          savedAnswers: answers.length,
          clarificationId,
          savedClarificationAnswers: clarificationAnswers?.length ?? 0,
          status: "submitted",
        },
        { status: 201 }
      );
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    if (error instanceof SyntaxError) {
      return jsonError("Request body must be valid JSON");
    }
    if (isMissingSchemaError(error)) {
      return jsonError(
        "Database schema is outdated. Run npm run db:migrate",
        503
      );
    }

    return handleError(error);
  }
}
