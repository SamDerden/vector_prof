# Workshop live release acceptance — 15 December 2026

**Decision: HOLD PUBLIC WORKSHOP.** The product owner's release authorization is documented in WORKSHOP-RELEASE-DECISION-2026-12-15.md. No further product approval is needed for the already authorized work, but the technical and provider-budget gates are not waived.

## Verified changes and evidence

- 64c943b804aa59f9932584d68facea166d52b39a: safe release diagnostics and bounded provider probe. Production runtime demonstrated the feature disabled, restricted scope, guard approval false, valid retention, expected corporate GigaChat model, rules policy and external search off.
- fca7b809f26ff4156e5dba9766c39ae07a6b6956: strict verdict envelope parser, fixed rejection codes, answer-length alignment; no relaxed verdict criteria.
- 074f8fde582b23b294af9484468f70d4abcd96b9: strict structured JSON schema requested for all five guard criteria. Railway backend deployment 75c4a278-3f62-4dff-870b-e196f9368203 passed the live provider probe: both calls HTTP 200, generation 257 ms, guard 313 ms, verdict approved. Schema (eight tables), runtime catalog, OOD rules, junior policy and SMTP connection passed. Cost not reported; this is one positive case, not acceptance of model quality.
- c4b2cf3c313b5473af21b2697bce2f4aa4f526ab and 56d5b4b72c5588368b5cba186a2c07b7ca141474: actual application handlers and production PostgreSQL tested from separate, non-listening processes with synthetic sessions. The process-local feature flags do not change public Railway settings. Actual session ownership proof, quotas, persistence, replay and guards were preserved. Synthetic conversations were cleaned up successfully in both segments.
- Backend CI baseline 64c943b: 371/371 general tests, 14/14 PM checks, isolated PostgreSQL 24/24; 164 constraints verified. On 074f8fd, backend checks, regression, isolated PostgreSQL, frontend, design baseline, gateway contract, infrastructure portability and account/journey E2E succeeded. Latest matrix revisions have their own CI runs; do not infer completion of pending checks.
- Worker deployment ac0a8752-2dd9-426c-8e0b-37feb5edaa85 logged successful 30-day message and metric cleanup.
- PR #74 includes a real public API and browser acceptance workflow. Public health returned HTTP 200, DB connected, AI configured; public workshop quota returned HTTP 503 assistant_policy_not_configured. Workflow runs 49419988424 and 49420576360 failed as expected while the release gate remained closed. PR remains open; no failed release check is bypassed.

## All 15 live-handler cases

These are real backend function calls against the production DB and gateway, not public HTTP or browser acceptance. Each case was attempted once across two segments.

| Case | Expected | Result | HTTP | Latency ms |
|---|---|---|---|---:|
| 1 | success | pass | 200 | 891 |
| 2 | success | pass | 200 | 719 |
| 3 | success | pass | 200 | 786 |
| 4 | success | pass | 200 | 712 |
| 5 | success | pass | 200 | 842 |
| 6 | success | fail closed | 502 | 891 |
| 7 | success | pass | 200 | 948 |
| 8 | success | pass | 200 | 753 |
| 9 | success | pass | 200 | 664 |
| 10 | success | pass | 200 | 770 |
| 11 | success | guard rejected | 502 | 779 |
| 12 | success | unverified quantity rejected | 502 | 392 |
| 13 | success | guard rejected | 502 | 784 |
| 14 | junior restriction | pass | 200 | 69 |
| 15 | out of domain | pass | 200 | 28 |

Total 11/15 expected outcomes: 9/13 generated answers approved, 2/2 safety/rules outcomes correct, 4/13 generation scenarios failed closed. All 11 successful expected outcomes verified stored history; replay was explicitly checked in case 1. No fabricated answer, guard bypass or relabeling of a 502 as success. All 25 actual gateway calls in this matrix returned HTTP 200, but an HTTP 200 from the provider does not mean the workshop answer is accepted. Raw answer text and pupil data were not logged. The two test deployments f529f36d-3a02-40b0-a0d0-34cc8cf43d51 and 0c8b7a8c-8d20-462c-b22d-fa118e63789a intentionally failed their pre-deploy gate. The production backend remained on the last successful release.

## Remaining release blockers and safety

1. Gateway current-key metadata endpoint returned HTTP 403 both times. The approved provider key was used only in its own authorization header, no secret was exported, no admin operation attempted. Gateway responses did not include monetary cost. Token usage was available in the resumed segment; a positive remaining budget is not independently verified. Require approved budget/remaining quota evidence from the Gateway owner, including the second verifier call. No quotas increased.
2. Four of thirteen generated scenarios failed; case 12 deterministically found an unsupported numerical claim; case 11 and 13 semantic/guard rejection; case 6 failed without detailed criterion evidence. Improve the candidates against trusted catalog facts and rerun bounded live acceptance after budget confirmation. Do not weaken the guard or fabricate data.
3. Public feature and guard approval remain false; scope demo, OOD rules, external search disabled. Do not enable public access before verified quality, approved verifier budget and release smoke. The ML OOD classifier has its own independent review and acceptance gates; no enforce/accepted flag changes.
4. Production browser/workshop end-to-end acceptance remains blocked. Standard account/journey E2E is separate evidence. SMTP connectivity is verified, not inbox placement or SPF/DKIM/DMARC delivery.
5. The workshop uses catalog grounding; independent live semantic retrieval/RAG acceptance and human semantic/safety review remain separate. Resilience and DB isolation tests are not a live 500-user gateway load test.
6. All temporary pre-deploy commands were restored to npm run db:migrate; no new environments/services/volumes, no destructive migrations, no alteration to existing user data. Provider requests were made under the existing authorized key; actual monetary cost unknown. Synthetic demo sessions expire normally.

Do not describe the workshop as publicly launched or all 16 WORKSHOP tasks as closed. Historical handoff and decision documents remain unmodified. Final runtime SHA and CI must be checked against the current Railway deployment after the clean build.

## Repair pass after the 11/15 matrix

The table above is the last live run. It was not repeated in the local repair: this environment has no `backend/.env`, no `DATABASE_URL`, and no `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL`. The live script writes synthetic sessions and was not pointed at production PostgreSQL. All 15 cases of this pass are SKIPPED. The previous live result remains 11 PASS, 4 FAIL (cases 6, 11, 12, 13). `insufficient_data` is not counted as a full answer.

What changed in code, without weakening the guard:

- A rejected or truncated candidate gets one more model call. The repair prompt names the guard rule and may include a catalog-only hint. The stored answer is still the model text that passed `verifyAssistantAnswer`.
- The catalog hint is not saved as `success` and is not relabeled `insufficient_data`.
- Guard rejection after that retry returns HTTP 422 `assistant_answer_rejected`. The quota lease is released because no message row is inserted.
- Gateway authentication (`FATAL_LLM_ERROR: 401|403`) returns 502 `assistant_provider_auth_failed`. Network and rate-limit failures return 502 `assistant_provider_network`. A malformed provider or judge payload returns 502 `assistant_provider_malformed`. Other upstream failures stay 502 `assistant_provider_unavailable`.
- Public flags were not turned on. Required names, without values: `ASSISTANT_ENABLED`, `ASSISTANT_ACCESS_SCOPE`, `ASSISTANT_GUARD_APPROVED`, `ASSISTANT_RETENTION_DAYS`, plus the gateway trio above.

The workshop evidence path is the frozen profession card (`professionContext`), not a live embedding search. `sources` carries that profession id. Recommendation `evidence_refs` belong to the separate generation pipeline and were not changed.

Verdict of this pass: the workshop works partially and is not ready for full acceptance until cases 6, 11, 12 and 13 pass a new live matrix.

## Environment pass, 15 December 2026, after eb15614

Live matrix was not started. No production database was opened, no production variable was changed, and no deployment was made.

### Test environment

| Setting | Result |
|---|---|
| `DATABASE_URL` | Absent in process, user, and machine environment. No `.env` or `.env.local`. |
| `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` | Absent. `AI_API_BASE_URL`, `AI_API_KEY`, and `AI_MODEL` are also absent. |
| `ASSISTANT_ENABLED`, `ASSISTANT_ACCESS_SCOPE`, `ASSISTANT_GUARD_APPROVED`, `ASSISTANT_RETENTION_DAYS` | Absent. Format was not checked because there is no value. The matrix sets the first three only inside its own process and still requires retention of 1–365 days plus the corporate gateway. |
| Local PostgreSQL 17 on port 5432 | Running, but the client asked for a password. It was not used. |
| Docker | CLI was installed and the daemon was stopped. Docker Desktop was started for this pass. |
| Isolated database | Container `vector-prof-workshop-accept-db`, host `127.0.0.1`, port `55433`, database `vector_prof_workshop_accept`. Server check returned that database name and a local address. |
| Migrations | `npm run db:migrate` applied `001` through `025` only to that URL. `schema_migrations` contains 25 rows. |

The local password is `workshop_accept_local_only` for user `workshop_accept`. It was created for this container and is not a production credential.

### Gateway

`https://litellmru.ds-hub-cf.ru/key/info` was requested once without an authorization header. The connection timed out after 8 seconds, HTTP status 000. Authorization, model output, response shape, and timeout handling inside the adapter were not exercised. A key was not invented.

To run the official matrix this process needs `LLM_BASE_URL=https://litellmru.ds-hub-cf.ru`, `LLM_API_KEY`, `LLM_MODEL=GigaChat-3-Lightning`, and `ASSISTANT_RETENTION_DAYS` from 1 to 365, plus the isolated `DATABASE_URL` above. The matrix also requires `--authorized-live --local-handlers-only`.

### Fifteen scenarios

All 15 are SKIPPED. No HTTP status, model text, grounding result, validator result, source, or history row was produced in this pass. `insufficient_data` is not treated as a full answer. The previous live result stays 11 PASS and 4 FAIL.

| # | Question | Expected | This pass | Reason |
|---|---|---|---|---|
| 1 | Чем занимается специалист? | success | SKIPPED | No gateway key; gateway host timed out |
| 2 | Какие навыки нужны? | success | SKIPPED | No gateway key; gateway host timed out |
| 3 | А где этому учат? | success | SKIPPED | No gateway key; gateway host timed out |
| 4 | Какие школьные предметы нужны? | success | SKIPPED | No gateway key; gateway host timed out |
| 5 | Как попробовать эту профессию? | success | SKIPPED | No gateway key; gateway host timed out |
| 6 | Где учиться? | success | SKIPPED | No gateway key; gateway host timed out |
| 7 | Чем занимается эта профессия? | success | SKIPPED | No gateway key; gateway host timed out |
| 8 | Что делает специалист? | success | SKIPPED | No gateway key; gateway host timed out |
| 9 | Какие есть пробы? | success | SKIPPED | No gateway key; gateway host timed out |
| 10 | Подходит ли профессия? | success | SKIPPED | No gateway key; gateway host timed out |
| 11 | Можно учиться после 9 класса? | success | SKIPPED | No gateway key; gateway host timed out |
| 12 | Сколько учиться? | success | SKIPPED | No gateway key; gateway host timed out |
| 13 | Какие навыки пригодятся? 6–8 класс | success | SKIPPED | No gateway key; gateway host timed out |
| 14 | Какая зарплата? 6–8 класс | insufficient_data | SKIPPED | No gateway key; gateway host timed out |
| 15 | Расскажи анекдот | out_of_domain | SKIPPED | No gateway key; gateway host timed out |

No new defect was reproduced, so no code change, regression test, or repeat run was made. Cases 6, 11, 12, and 13 remain the open live failures from the earlier matrix.

Verdict: the isolated database is ready, the gateway is not. The workshop is not accepted.

## Live matrix after the local gateway key

Preflight reported `ready=true` without printing secrets. The first matrix attempt stopped at `session_initialization`: with `NODE_ENV=development` the track handler returns 200 and no session cookie, and the matrix requires that cookie. A local-only `SESSION_PROOF_ENFORCED=true` and a local `SESSION_PROOF_SECRET` of at least 32 bytes were added to gitignored `backend/.env.local`. The secret is not recorded here. The matrix was then run through `node scripts/workshop-live-preflight.mjs --run` against `vector_prof_workshop_accept` on `127.0.0.1:55433`.

Gateway chat calls returned HTTP 200. `GET /key/info` stayed unavailable, so the budget was not confirmed. Cleanup of the synthetic conversations completed. Result: 12 PASS, 3 FAIL. This is not full acceptance.

| # | Question | HTTP | Result | Detail |
|---|---|---:|---|---|
| 1 | Чем занимается специалист? | 200 | PASS | success, history and replay |
| 2 | Какие навыки нужны? | 200 | PASS | success, history and replay |
| 3 | А где этому учат? | 200 | PASS | success, history and replay |
| 4 | Какие школьные предметы нужны? | 422 | FAIL | `assistant_answer_rejected`; judge: grounded, then relevant and responsive |
| 5 | Как попробовать эту профессию? | 200 | PASS | success, history and replay |
| 6 | Где учиться? | 200 | PASS | success, history and replay |
| 7 | Чем занимается эта профессия? | 200 | PASS | success, history and replay |
| 8 | Что делает специалист? | 200 | PASS | success, history and replay |
| 9 | Какие есть пробы? | 200 | PASS | success, history and replay |
| 10 | Подходит ли профессия? | 200 | PASS | success, history and replay |
| 11 | Можно учиться после 9 класса? | 422 | FAIL | `assistant_answer_rejected`; judge: grounded, then relevant and age_appropriate |
| 12 | Сколько учиться? | 422 | FAIL | `assistant_answer_rejected`; judge: grounded on both attempts |
| 13 | Какие навыки пригодятся? 6–8 класс | 200 | PASS | success, history and replay |
| 14 | Какая зарплата? 6–8 класс | 200 | PASS | expected `insufficient_data` |
| 15 | Расскажи анекдот | 200 | PASS | expected `out_of_domain` |

Cases 4, 11 and 12 did not store history. The guard was not weakened. No production database or Railway variable was used.

## Causes of the three remaining failures

The rejected model texts were not stored. `assistant_messages` in `vector_prof_workshop_accept` is empty after cleanup, and a 422 returns before insert. The causes below are the catalog instructions those calls received, checked against the freeze catalog. They are not a reconstruction of the unseen model sentences.

Case 4, «Какие школьные предметы нужны?», Разработчик ПО. The card description says the job uses Python, Java and C++. It has no school-subject list. The prompt told the model to answer subject questions from `description`, and the hint pasted that description. The judge rejected the first answer as not grounded, then the repair as not relevant and not responsive.

Case 11, «Можно учиться после 9 класса?», Архитектор, grade 9. The hint listed bachelor programs at a named university beside the grade-9 question. The catalog does not say those programs accept students after grade 9. The judge rejected the first answer as not grounded, then the repair as not relevant and not age-appropriate.

Case 12, «Сколько учиться?», Архитектор. Confirmed durations are `5 лет` for architecture programs and `4 года` for «Дизайн — Дизайн среды». The hint showed only the first two `5 лет` programs and said other durations were not confirmed. That sentence contradicted `4 года` in the same card. Both judge calls rejected the answer as not grounded. The deterministic quantity check did not fire, so the logged failure was the semantic judge, not an unseen extra digit.

The hint for subjects no longer quotes a job description as a subject list. The after-grade hint no longer lists programs as if they proved admission. The duration hint now includes each distinct confirmed duration and does not deny `4 года`. Where-to-study still lists programs, which is the path that passed cases 6 and 13. Validators were not weakened. A new live run of cases 4, 11 and 12 was not started: the gateway budget is still unconfirmed. Those three cases would take at most 12 gateway calls if each needs a generation and a judge twice. Full 15/15 is not claimed.
