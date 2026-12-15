# Workshop release decision — 2026-12-15

Status: owner-authorized release scope; technical go-live gates pending verification.

The project owner, creator and project manager has explicitly authorized inclusion of the career workshop in the current release and demonstration, configuration of `ASSISTANT_ENABLED`, related flags and authorized integrations, necessary additive migrations, code changes, GitHub main integration and Railway production deployment within existing access and budget limits. This supersedes the earlier exclusion from the demonstration only; it is not evidence that the feature is already functional, nor a waiver of security, privacy, provider quotas or acceptance requirements.

## Release requirements
- Public workshop must deliver actual GigaChat responses through the approved gateway, with catalog grounding, answer verification, age policy, ownership, retention and quotas intact.
- `ASSISTANT_ENABLED=true` only after applicable gates are verified. Public access scope is authorized as a product decision; `ASSISTANT_GUARD_APPROVED` must reflect the documented verifier-call approval and budget evidence, not be set merely to obtain a successful UI. OOD ML enforcement requires its independent release gate; retain the approved rules policy until that gate is met. No unapproved external search.
- No fabricated model responses or acceptance evidence, no destructive database actions, no new paid resources without applicable approval.
- Verify current SHA, live gateway and guard, actual configuration, retention cleanup, migrations, authorized synthetic browser/API tests and regression suites before production activation. Roll back safely if critical issues arise.

## Evidence at baseline
- GitHub main `b06bba4210340ca01d0c02077b90094a9f9155b7`; Railway frontend, backend, worker and OOD deployment metadata matched that SHA; ten push workflows reported success.
- Backend startup reports migrations 013, 015, 020, 021 and 022 already applied (migration ledger evidence, not a direct schema inspection).
- Railway OAuth returns variable names only; runtime values and guard readiness were not independently verified. Public HTTP and browser acceptance were not available from this execution environment. No claim of live workshop acceptance is made.

See `docs/P0-AI-RECOVERY-2026-12-14.md`, `docs/deployment-variables.md`, `docs/ood-release-gates.md` and `backend/scripts/workshop-live-acceptance.mjs` for technical conditions. Historical handoff and results remain unchanged.
