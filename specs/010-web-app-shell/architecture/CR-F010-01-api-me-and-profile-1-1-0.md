# Change request CR-F010-01

- **Raised by (person or agent session) and date:** plan-stage agent session for F-010 (role B04), 2026-12-03.
- **What changes (IDs, files):**
  - Public API: `GET /api/me` 1.0.0 → 1.1.0, new file `specs/010-web-app-shell/contracts/bff-me.openapi.yaml`
    (adds `roles`, `environmentMode`; new 403 reason `no_hub_role`). F-004's `bff-auth.openapi.yaml` is not
    edited (ADR-F010-01).
  - Schema: environment profile 1.0.0 → 1.1.0, new file
    `specs/010-web-app-shell/contracts/environment-profile.schema.json` (adds `identity.hubGroupRoles`,
    `shell`, and `simulatedDataMarker` true outside live). F-004's file is not edited (ADR-F010-02).
  - Code touched: `services/bff/src/api/me-route.ts`, `services/bff/src/auth/auth-decision.ts`, new
    `services/bff/src/auth/hub-roles.ts`, `services/bff/src/config/environment-profile.ts` (schema path and
    the two loader checks), `apps/web/src/shared/config/web-settings.ts`, `apps/web/vite.config.ts`,
    `apps/web/src/shared/api/bff-types.ts` (regenerated), `package.json` script `generate:api-types` (new
    contract path), fixture profiles under `tests/fixtures/environment-profiles/`.
  - Requirements: F-010 FR-004, FR-005, FR-006, FR-010, FR-017, FR-022, FR-025; decisions D1, D2, D3.
- **Why:** AGENTS.md requires an ADR and a G3 change request for a public API change and a schema change; the
  spec (D2, "Other flags for plan") and the G2 approval note name both.
- **Impact:**
  - Scope: none beyond the F-010 spec.
  - Design: ADR-F010-01, ADR-F010-02.
  - Tasks: F-004 tests that assert the 1.0.0 reply shape, the `simulated` marker switch and `SignedInHome`
    move to 1.1.0 and the shell (spec "Other flags for plan"); the two board-reader accounts' expected sign-in
    outcome changes from `signed_in` to `not_allowed` (generated).
  - Tests: contract tests against 1.1.0 refuse undeclared properties; a loader test per new rule.
  - Cost: none.
  - Schedule: tasks that sign in seeded users wait for the new seed review record (plan DG-04, DG-11).
  - Risk: a profile placed by a person in `environments/` at 1.0.0 is refused at start until updated
    (**Observed**: no such profile is in the repository).
  - E11 change impact review: not run by this session; for the reviewer.
- **Gates to re-approve:** G3 for F-010. F-004 is merged; no F-004 gate is reopened, because no F-004 artifact
  is edited.
- **Decision (approver, date):** _for the architect at G3._

Rule: after approval, the affected artifacts are edited, re-hashed and their gates re-approved.
