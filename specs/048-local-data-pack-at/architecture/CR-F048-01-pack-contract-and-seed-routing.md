# Change request CR-F048-01

- **Raised by (person or agent session) and date:** plan-stage agent session for F-048 (role B04), 2026-12-01.
- **What changes (IDs, files):**
  - The pack contract for packs 2.x: new `specs/048-local-data-pack-at/contracts/local-pack.schema.json`. The F-003 `synthetic-pack.schema.json` is not edited (ADR-F048-01).
  - Seed derivation and reconciliation route items per mock and set aside listed fault fixtures: `data/synthetic/derive-seeds.ts` and `reconcile-seeds.ts` (ADR-F048-02).
  - The mock seed contract is **unchanged**.
  - Requirements: F-048 FR-001 to FR-019; F-003 FR-008 still holds.
- **Why:** AGENTS.md requires an ADR and a G3 change request for a schema change. The F-003 schema cannot hold the fields the Local pack's requirements depend on. The copy-all seed rule breaks SYN-CHK-17.
- **Impact:**
  - Scope: none beyond the F-048 spec.
  - Design: as the ADRs.
  - Tasks: F-003 tests that assume copy-all seeds are updated to the routed rule (stricter).
  - Tests: new contract tests.
  - Cost: none.
  - Schedule: none known.
  - Risk: consumers that read seeds expecting every item. **Observed**: no code reads a seed outside `data/synthetic/` and `tests/`. Two static fixture files, `mocks/fixtures/f003/catalogue.json` and `sys-006.json`, carry the old pack ID and no code reads them (`test-strategy.md`, "Changes to existing tests").
  - E11 change impact review: not run by this session; for the reviewer.
- **Gates to re-approve:** G3 for F-048. F-003 is merged; no F-003 gate is reopened, because no F-003 artifact is edited.
- **Decision (approver, date):** _for the architect at G3._

Rule: after approval, the affected artifacts are edited, re-hashed and their gates re-approved.
