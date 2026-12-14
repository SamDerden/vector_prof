# P0 AI recovery — 14.12.2026

Production: https://vector-app.up.railway.app/.

Observed on Railway Worker: earlier `gateway_config` fallbacks; later successful HTTP 200 gateway requests (3.6–5.4 s) followed by `validation` fallback. HTTP 200 is not acceptance of model output. PR #70 preserves semantic checks and adds fixed validation reason codes plus a bounded correction attempt. Retention startup log confirms 30 days, zero deleted in the observed run.

Current Backend/Worker code includes explicit workshop release scope and retention. A demo release requires a verified approved account allowlist, guard approval and documented safe OOD policy. A public release has a distinct approval. Do not set approval flags simply to obtain a green UI. OAuth connection exposes variable names only; verify values and permission through an authorized operator. Missing allowlist is not evidence that the actual scope is demo; use fixed operational gate diagnostics. No values or user identifiers in technical reports.

Candidate integrates the already-deployed design, current retention and PR #70; fixes BvB test selector and public-design URL; fixes truthful provenance on restoring a saved result. Current production SHA and workflow checkout SHA are separate facts. The sequential live test uses only public demo profiles, no mocks or real pupil data, stops on provider/queue HTTP failures and reports saved result provenance separately from cached LLM. No public activation is claimed. Live acceptance must be repeated on the actual deployed release; workshop evidence requires the appropriate approved scope.
