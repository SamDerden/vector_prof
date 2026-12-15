# Production release control checkpoint — 15.12.2026

The source report and ZIP describe production b06bba4 and an isolated synthetic database. They are historical evidence, not acceptance of the current deployment. Current main 78fc0d0 includes the owner's product authorization and live-handler workshop diagnostics. PR #73 integrates these changes with the residual candidate without altering the public workshop configuration. PR #74 separately covers public workshop acceptance; retain its failed live checks until the corresponding gates are met.

## Production safeguards

- Four app services follow main. Backend source checkSuites=false; GitHub main protection read reports protected=false and the detailed admin endpoint returns 403 to the integration. No supported action has been found to set the CI gate. Do not merge while automatic rollout and mandatory release gates remain unresolved. Repository/Railway admin must enable required checks for the exact tested SHA or arrange an approved manual rollout. Check all four services and final merge SHA, not only Backend health.
- Fresh production volume backup: dc9b6757-5f66-4747-b088-bd6aa42da85c, 122 MB, observed 2026-12-15 00:11 UTC. A snapshot is NOT a restore rehearsal. Never stage or accept restore on the running PostgreSQL volume for a test. Use the existing encrypted logical backup/restore scripts within an approved isolated environment. Verify RPO/RTO and compatibility with new writes. No permission to transfer school data outside its approved environment is inferred from this report.
- The live AI test now requires explicit test and Gateway budget confirmation, a full expected Backend revision, an unchanged revision before each synthetic profile and after the batch, and saved-result verification after reload. Default diagnostics-only scope does not activate or test a blocked workshop. Full scope requires the public gates and is not sufficient alone for the complete multi-profession acceptance. Record actual Frontend, Worker and OOD deployment IDs/SHAs before and after the batch independently; the health API proves Backend revision and configuration, not Worker version or actual provider response identity.
- Do not use any existing failed live workflow rerun with a historical checkout as acceptance of a different SHA. No new live provider calls are authorized solely by the presence of a key; prior key-info HTTP 403 leaves the remaining verifier budget unconfirmed.

## Outstanding external decisions

Independent OOD issue #32, AN-04 school approval, 1–4/5 grade master questionnaire, AN-05 (including prof_127), Gateway provider budget/capacity, approved production-data recovery environment, and authorized SMTP test recipient and delivered headers. The owner's product-scope approval is already recorded; do not request it again. The technical gates remain in force. No new public feature flag, paid permanent service, or production data restore is authorized by this checkpoint.

Keep the original design and canonical production URL https://vector-app.up.railway.app/.
