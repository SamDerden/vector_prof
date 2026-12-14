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
