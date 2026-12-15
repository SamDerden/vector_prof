import { API_BASE } from "./api";
import {
  DEFAULT_GENERATION_ERROR,
  GENERATION_RATE_LIMITED,
  GENERATION_SESSION_EXPIRED,
  generationConflictKind,
  presentGeneration,
} from "./generation-result";
import {
  browserSessionId,
  browserStorage,
  generationSessionScope,
  openGenerationRequest,
  readGenerationRequest,
  rotateSessionId,
  sessionHeader,
  settleGenerationRequest,
  type SessionScope,
} from "./session-store";

export type StudentDossier = {
  studentId: number;
  grade: number;
  city: string;
  questionnaireName: string;
  answers: Array<{ questionId: string; answer: unknown; question: string }>;
};
export type ClarificationQuestion = {
  question_id: string;
  text: string;
  type: string;
  max_selections?: number;
  options: Array<{ value: string; label: string; allow_custom_text?: boolean; exclusive_with?: string[] }>;
};
export type GenerationQueueUpdate = { jobStatus: "pending" | "running"; queuePosition: number | null; estimatedWaitSeconds: number | null };
function reportQueueProgress(body: Record<string, unknown>, callback?: (progress: GenerationQueueUpdate) => void) {
  if (!callback) return;
  const jobStatus = body.jobStatus;
  if (jobStatus !== "pending" && jobStatus !== "running") return;
  const queuePosition = typeof body.queuePosition === "number" && Number.isFinite(body.queuePosition) && body.queuePosition >= 1 ? body.queuePosition : null;
  const estimatedWaitSeconds = typeof body.estimatedWaitSeconds === "number" && Number.isFinite(body.estimatedWaitSeconds) && body.estimatedWaitSeconds >= 0 ? body.estimatedWaitSeconds : null;
  callback({ jobStatus, queuePosition, estimatedWaitSeconds });
}
export type GeneratedRecommendation = {
  result: Record<string, unknown>;
  notice: string | null;
  schoolGrade?: number;
};

export function generationScreenFromResume(
  restored: GeneratedRecommendation | { ok: false; message: string } | null,
  gradeShowsProfessions: boolean
): { result: Record<string, unknown> | null; error: string; notice: string; view: "results" | "profile" | null } {
  if (!restored || "ok" in restored) {
    return {
      result: null,
      error: restored && "message" in restored ? restored.message : "",
      notice: "",
      view: null,
    };
  }
  return {
    result: restored.result,
    error: "",
    notice: restored.notice ?? "",
    view: gradeShowsProfessions ? "profile" : "results",
  };
}

function terminalJobFailure(status: number, payload: unknown): boolean {
  if (status === 409) return generationConflictKind(payload) === "idempotency";
  if (status !== 502 || !payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const details = (payload as { details?: { jobStatus?: unknown } }).details;
  return Boolean(details) && typeof details === "object" && (details as { jobStatus?: unknown }).jobStatus === "failed";
}

class GenerationRequestError extends Error {
  readonly terminalJob: boolean;

  constructor(message: string, terminalJob = false) {
    super(message);
    this.terminalJob = terminalJob;
  }
}

export function generationErrorMessage(error: unknown): string {
  if (error instanceof GenerationRequestError) return error.message;
  const status = error instanceof Error ? (error as Error & { status?: number }).status : undefined;
  if (status === 410) return GENERATION_SESSION_EXPIRED;
  if (status === 429) return GENERATION_RATE_LIMITED;
  return DEFAULT_GENERATION_ERROR;
}

export async function backendGet<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, { cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Ошибка сервера ${response.status}`);
  return payload as T;
}

async function request<T>(path: string, session: string, body: unknown): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-Session-ID": session },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (path === "/api/track/select" && response.status === 429) {
      throw new GenerationRequestError("Сейчас много учеников начинают диагностику. Повтори попытку через минуту.");
    }
    const error = new Error(payload.error || `Ошибка сервера ${response.status}`) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return payload as T;
}

export async function fetchDemoStudents() {
  const response = await backendGet<{ data: StudentDossier[] }>("/api/demo/students");
  if (response.data.length !== 15) throw new Error("Не удалось загрузить все 15 анкет");
  return response.data;
}

export async function fetchClarificationQuestions(grade?: number) {
  const suffix = grade === undefined ? "" : "?grade=" + encodeURIComponent(String(grade));
  const response = await backendGet<{ data: ClarificationQuestion[] }>("/api/clarification/questions" + suffix);
  if (response.data.length !== 6) throw new Error("Ожидалось шесть уточняющих вопросов Sofi");
  return response.data;
}

export async function fetchStoredSession(
  scope: SessionScope,
  storage?: Pick<Storage, "getItem">,
  fetchImpl: typeof fetch = fetch
): Promise<{ status: number; body: unknown }> {
  const headers = sessionHeader(scope, storage ?? browserStorage(scope));
  if (!headers) return { status: 404, body: null };
  const response = await fetchImpl(`${API_BASE}/api/session`, {
    cache: "no-store",
    headers,
  });
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body };
}

function readPayload(raw: string): { payload: unknown; parsedJson: boolean } {
  if (!raw.trim()) return { payload: null, parsedJson: false };
  try {
    const payload = JSON.parse(raw);
    return { payload, parsedJson: payload !== null && typeof payload === "object" };
  } catch {
    return { payload: null, parsedJson: false };
  }
}

async function pollGenerationJob(
  session: string,
  requestId: string,
  signal: AbortSignal | undefined,
  fetchImpl: typeof fetch,
  onProgress?: (progress: GenerationQueueUpdate) => void
): Promise<GeneratedRecommendation> {
  for (let attempt = 0; attempt < 300; attempt += 1) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const response = await fetchImpl(`${API_BASE}/api/recommendations/jobs/${requestId}`, {
      cache: "no-store",
      headers: { "X-Session-ID": session },
      signal,
    });
    if (response.status === 410 || response.status === 403) {
      const expired = new Error(GENERATION_SESSION_EXPIRED) as Error & { status?: number };
      expired.status = 410;
      throw expired;
    }
    const raw = await response.text();
    const { payload, parsedJson } = readPayload(raw);
    if (
      response.status === 200 &&
      parsedJson &&
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      (payload as { status?: unknown }).status === "generated"
    ) {
      const completed = presentGeneration(201, payload, true);
      if (!completed.ok || completed.pending) throw new Error("Не удалось собрать рекомендации. Попробуй ещё раз.");
      return { result: completed.body, notice: completed.notice };
    }
    const presented = presentGeneration(response.status, parsedJson ? payload : null, parsedJson);
    if (!presented.ok) throw new GenerationRequestError(presented.message, terminalJobFailure(response.status, payload));
    if (!presented.pending) return { result: presented.body, notice: presented.notice };
    reportQueueProgress(presented.body, onProgress);
    await new Promise((resolve) => setTimeout(resolve, presented.retryAfterMs));
  }
  throw new GenerationRequestError("Рекомендации ещё собираются. Вернись чуть позже.");
}

export async function resumeStoredGeneration(
  scope: SessionScope,
  options: { signal?: AbortSignal; storage?: Pick<Storage, "getItem" | "setItem">; fetchImpl?: typeof fetch; onProgress?: (progress: GenerationQueueUpdate) => void } = {}
): Promise<GeneratedRecommendation | { ok: false; message: string } | null> {
  const storage = options.storage ?? browserStorage(scope);
  const fetchImpl = options.fetchImpl ?? fetch;
  const headers = sessionHeader(scope, storage);
  if (!headers) return null;
  const response = await fetchImpl(`${API_BASE}/api/session`, { cache: "no-store", headers, signal: options.signal });
  const raw = await response.text();
  const { payload, parsedJson } = readPayload(raw);
  if (response.status === 410) {
    if (!options.signal?.aborted) rotateSessionId(scope, storage);
    return { ok: false, message: "Срок действия сессии истёк. Начни анализ заново — ответы можно выбрать повторно." };
  }
  if (!response.ok || !parsedJson || !payload || typeof payload !== "object") return null;
  const body = payload as {
    activeJob?: { requestId?: string; jobStatus?: string };
    profile?: { schoolGrade?: number } | null;
    recommendation?: Record<string, unknown> | null;
  };
  const grade = body.profile?.schoolGrade;
  const profile = typeof grade === "number" && Number.isInteger(grade) && grade >= 1 && grade <= 11 ? { schoolGrade: grade } : {};
  // The server's latest saved recommendation is authoritative. A failed
  // refresh must not hide a previously saved result or revive an older job.
  const saved = body.recommendation && typeof body.recommendation === "object"
    ? presentGeneration(201, body.recommendation, true) : null;
  const savedResult = saved?.ok && !saved.pending
    ? { result: saved.body, notice: saved.notice, ...profile } : null;
  const previousAfterFailure = (): GeneratedRecommendation | null => savedResult
    ? { ...savedResult, notice: ["Не удалось обновить рекомендации. Предыдущий результат сохранён.", savedResult.notice].filter(Boolean).join(" ") }
    : null;
  const active = body.activeJob;
  if (active && (active.jobStatus === "pending" || active.jobStatus === "running") && typeof active.requestId === "string") {
    try {
      const completed = await pollGenerationJob(headers["X-Session-ID"], active.requestId, options.signal, fetchImpl, options.onProgress);
      if (readGenerationRequest(scope,storage)?.requestId===active.requestId)settleGenerationRequest(scope,storage);
      return { ...completed, ...profile };
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return null;
      if (error instanceof Error && (error as Error & { status?: number }).status === 410 && !options.signal?.aborted) {
        rotateSessionId(scope, storage);
        return { ok: false, message: "Сессия истекла. Начни анализ заново." };
      }
      if(error instanceof GenerationRequestError&&error.terminalJob&&readGenerationRequest(scope,storage)?.requestId===active.requestId)settleGenerationRequest(scope,storage);
      return previousAfterFailure() ?? { ok: false, message: generationErrorMessage(error) };
    }
  }
  const stored = readGenerationRequest(scope, storage);
  if (savedResult && (!stored || stored.state === "settled")) return savedResult;
  if (stored) {
    let jobResponse: Response;
    let jobRaw: string;
    try {
      jobResponse = await fetchImpl(`${API_BASE}/api/recommendations/jobs/${stored.requestId}`, {
        cache: "no-store",
        headers,
        signal: options.signal,
      });
      jobRaw = await jobResponse.text();
    } catch (error) {
      if (options.signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) return null;
      // The session already returned a saved recommendation. A transient
      // failure reading the job must not send the pupil back to the start.
      const previous = previousAfterFailure();
      if (previous) return previous;
      throw error;
    }
    if (options.signal?.aborted) return null;
    const job = readPayload(jobRaw);
    if (jobResponse.status === 410) {
      if (!options.signal?.aborted) rotateSessionId(scope, storage);
      return { ok: false, message: "Сессия истекла. Начни анализ заново." };
    }
    if (jobResponse.status === 502) {
      const presented = presentGeneration(502, job.parsedJson ? job.payload : null, job.parsedJson);
      if(terminalJobFailure(502,job.payload)&&readGenerationRequest(scope,storage)?.requestId===stored.requestId)settleGenerationRequest(scope,storage);
      return previousAfterFailure() ?? { ok: false, message: presented.ok ? "Не удалось собрать рекомендации. Попробуй ещё раз." : presented.message };
    }
    if (
      jobResponse.status === 200 &&
      job.parsedJson &&
      job.payload &&
      typeof job.payload === "object" &&
      !Array.isArray(job.payload) &&
      (job.payload as { status?: unknown }).status === "generated"
    ) {
      const presented = presentGeneration(201, job.payload, true);
      if (presented.ok && !presented.pending) {
        if(readGenerationRequest(scope,storage)?.requestId===stored.requestId)settleGenerationRequest(scope,storage);
        return { result: presented.body, notice: presented.notice, ...profile };
      }
    }
  }
  return savedResult;
}

// Explicit user action: do not create or rotate a session, or re-submit a questionnaire.
export async function refreshSavedRecommendation(scope:SessionScope,recommendationId:string,options:{
 signal?:AbortSignal;storage?:Pick<Storage,"getItem"|"setItem">;fetchImpl?:typeof fetch;onProgress?:(progress:GenerationQueueUpdate)=>void;
}={}):Promise<GeneratedRecommendation>{
 const storage=options.storage??browserStorage(scope),fetchImpl=options.fetchImpl??fetch;
 const headers=sessionHeader(scope,storage);
 if(!headers)throw new GenerationRequestError("Сохранённая сессия недоступна.");
 const requestId=openGenerationRequest(scope,storage);
 const response=await fetchImpl(`${API_BASE}/api/recommendations/generate`,{
  method:"POST",cache:"no-store",headers:{...headers,"Content-Type":"application/json","Idempotency-Key":requestId},
  body:JSON.stringify({refreshRecommendationId:recommendationId}),signal:options.signal
 });
 const payload=readPayload(await response.text());
 const shown=presentGeneration(response.status,payload.payload,payload.parsedJson);
 if(!shown.ok){
  if(response.status===409||terminalJobFailure(response.status,payload.payload))settleGenerationRequest(scope,storage);
  throw new GenerationRequestError(shown.message);
 }
 try{
  const result=shown.pending?await pollGenerationJob(headers["X-Session-ID"],shown.requestId,options.signal,fetchImpl,options.onProgress):{result:shown.body,notice:shown.notice};
  settleGenerationRequest(scope,storage);
  if(presentGeneration(201,result.result,true).ok && (result.result.generation as {mode?:unknown}|undefined)?.mode!=="llm")
    throw new GenerationRequestError("Модель пока не вернула подтверждённый результат. Предыдущий результат сохранён.");
  return result;
 }catch(error){
  if(error instanceof GenerationRequestError&&error.terminalJob)settleGenerationRequest(scope,storage);
  throw error;
 }
}

export async function generateDemoWithBackend(input: {
  dossier?: StudentDossier;
  importId?: string;
  grade: number;
  track: string;
  diagnosticAnswers?: Array<{ questionId: string; answer: unknown }>;
  clarificationAnswers: Array<{ questionId: string; answer: string[] }>;
  signal?: AbortSignal;
  storage?: Pick<Storage, "getItem" | "setItem">;
  fetchImpl?: typeof fetch;
  onProgress?: (progress: GenerationQueueUpdate) => void;
}): Promise<GeneratedRecommendation> {
  const scope = generationSessionScope(input);
  let session = browserSessionId(scope);
  if (!session) throw new Error("Сессия доступна только в браузере");
  const storage = input.storage ?? browserStorage(scope);
  const fetchImpl = input.fetchImpl ?? fetch;
  const previousRequest = readGenerationRequest(scope, storage);
  if (previousRequest?.state === "open") {
    const existing = await fetchImpl(`${API_BASE}/api/recommendations/jobs/${previousRequest.requestId}`, {
      cache: "no-store", headers: { "X-Session-ID": session }, signal: input.signal,
    });
    if (existing.status === 200 || existing.status === 202) {
      const finished = await pollGenerationJob(session, previousRequest.requestId, input.signal, fetchImpl, input.onProgress);
      settleGenerationRequest(scope, storage);
      return finished;
    }
    if (existing.status === 502) {
      const failure = readPayload(await existing.text());
      if (terminalJobFailure(502, failure.payload)) settleGenerationRequest(scope, storage);
      else throw new GenerationRequestError("Сервис рекомендаций временно недоступен. Попробуй ещё раз.");
    }
    else if (![403,404,410].includes(existing.status)) throw new Error("Не удалось проверить предыдущий запрос. Попробуй позже.");
  }
  openGenerationRequest(scope, storage);
  const trackBody = {
    trackType: input.dossier ? "explore" : input.track,
    schoolGrade: input.dossier?.grade ?? input.grade,
    ...(input.dossier ? { demoStudentId: input.dossier.studentId } : {}),
  };
  try {
    if (!input.importId) await request("/api/track/select", session, trackBody);
  } catch (error) {
    const status = error instanceof Error ? (error as Error & { status?: number }).status : undefined;
    if (status !== 409 && status !== 410 && status !== 403) throw error;
    session = rotateSessionId(scope, storage);
    // Retry only the initial session selection; never replay diagnostic or
    // generation writes automatically after a failure on those endpoints.
    await request("/api/track/select", session, trackBody);
  }
  const answers = input.dossier?.answers.map(({ questionId, answer }) => ({ questionId, answer }))
    ?? input.diagnosticAnswers
    ?? [];
  if (!input.importId && !answers.length) throw new Error("Не заполнена исходная диагностика");
  // A 410 at any stage means the server rejected the expired session.
  // Recreate the session and replay the user's already supplied answers once.
  // Never retry a 409 from generation: that can be an idempotency conflict.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (input.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    try {
      let generationBody: { diagnosticId: string } | { importId: string };
      if (input.importId) {
        const confirmed = await request<{ importId: string; profileReadiness: string }>(`/api/diagnostics/import/${encodeURIComponent(input.importId)}/clarifications`, session, { answers: input.clarificationAnswers.map(item => ({ questionId: item.questionId, answer: item.answer.length === 1 ? item.answer[0] : { values: item.answer } })) });
        if (confirmed.importId !== input.importId || !["ready", "ready_limited"].includes(confirmed.profileReadiness)) throw new Error("Импортированный профиль не готов. Проверь документ и уточнения.");
        generationBody = { importId: input.importId };
      } else {
        const diagnostic = await request<{ diagnosticId: string }>("/api/diagnostic/submit", session, { answers, clarificationAnswers: input.clarificationAnswers });
        if (typeof diagnostic.diagnosticId !== "string" || !diagnostic.diagnosticId) throw new Error("Сервер не подтвердил сохранение диагностики");
        generationBody = { diagnosticId: diagnostic.diagnosticId };
      }
      const requestId = openGenerationRequest(scope, storage);
      const response = await fetchImpl(`${API_BASE}/api/recommendations/generate`, {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json", "X-Session-ID": session, "Idempotency-Key": requestId },
        body: JSON.stringify(generationBody),
        signal: input.signal,
      });
      if (response.status === 410) {
        const expired = new Error(GENERATION_SESSION_EXPIRED) as Error & { status?: number };
        expired.status = 410;
        throw expired;
      }
      const raw = await response.text();
      const { payload, parsedJson } = readPayload(raw);
      const presented = presentGeneration(response.status, parsedJson ? payload : null, parsedJson);
      if (!presented.ok) {
        if (terminalJobFailure(response.status, payload)) settleGenerationRequest(scope, storage);
        throw new GenerationRequestError(presented.message);
      }
      if (presented.pending) {
        reportQueueProgress(presented.body, input.onProgress);
        try {
          const finished = await pollGenerationJob(session, presented.requestId, input.signal, fetchImpl, input.onProgress);
          settleGenerationRequest(scope, storage);
          return finished;
        } catch (error) {
          if (error instanceof GenerationRequestError && error.terminalJob) settleGenerationRequest(scope, storage);
          throw error;
        }
      }
      settleGenerationRequest(scope, storage);
      return { result: presented.body, notice: presented.notice };
    } catch (error) {
      const status = error instanceof Error ? (error as Error & { status?: number }).status : undefined;
      if (input.importId || status !== 410 || attempt !== 0 || input.signal?.aborted) throw error;
      session = rotateSessionId(scope, storage);
      await request("/api/track/select", session, trackBody);
    }
  }
  throw new Error("Не удалось восстановить сессию.");
}
