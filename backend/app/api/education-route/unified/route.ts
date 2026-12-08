import { NextRequest, NextResponse } from "next/server";
import { abuseGuard } from "@/lib/abuse-guard";
import { isMissingSchemaError, query } from "@/lib/db";
import { handleError, jsonError, rateLimited } from "@/lib/http";
import { requireExistingSession } from "@/lib/session";
import { readUnifiedRoute, decorateUnifiedRoute, removeUnifiedItem, removeUnifiedItemSchema } from "@/lib/unified-education-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await requireExistingSession(request);
    if ("error" in session) return session.error;
    const limited = await abuseGuard.guardRead(session.sessionId);
    if (!limited.ok) return rateLimited(limited.retryAfterMs);
    const profile = await query("SELECT school_grade FROM profiles WHERE session_id=$1", [session.sessionId]);
    const grade = profile.rows[0]?.school_grade;
    const items = decorateUnifiedRoute(await readUnifiedRoute(query, session.sessionId), grade == null ? null : Number(grade));
    return NextResponse.json({items}, {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    if (isMissingSchemaError(error)) return jsonError("Database schema is outdated. Run npm run db:migrate", 503);
    return handleError(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await requireExistingSession(request);
    if ("error" in session) return session.error;
    const limited = await abuseGuard.guardWrite(session.sessionId);
    if (!limited.ok) return rateLimited(limited.retryAfterMs);
    let body: unknown;
    try { body = await request.json(); } catch { return jsonError("Request body must be valid JSON", 400); }
    const parsed = removeUnifiedItemSchema.safeParse(body);
    if (!parsed.success) return handleError(parsed.error);
    if (!await removeUnifiedItem(query, session.sessionId, parsed.data)) {
      return jsonError("Education route version conflict", 409);
    }
    return NextResponse.json({removed:true}, {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    if (isMissingSchemaError(error)) return jsonError("Database schema is outdated. Run npm run db:migrate", 503);
    return handleError(error);
  }
}
