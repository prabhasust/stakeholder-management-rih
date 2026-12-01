# F-003 Implementation Notes

## How to read this change

1. Read `data/synthetic/generate-pack.ts` and `specs/003-synthetic-data-pack-and/contracts/synthetic-pack.schema.json` to see that answer-key and audit data are separate from the runtime pack.
2. Read `tests/unit/answer-key-isolation.test.ts` and `data/synthetic/name-screening.ts` for the isolation and explicit screening-failure decisions.
3. Read `specs/003-synthetic-data-pack-and/checklists/spec-changes.md` for scope decisions carried to later features.

## Plan documents updated

- `quickstart.md`: added implementation execution evidence.
- `nfr-verification-plan.md`: recorded no-UI/accessibility not-applicable evidence.
- `cost-model.md`: reconciled the static build-time and repository-only implementation.
- `privacy-assessment.md`: reconciled answer-key isolation and seed access metadata.
- `threat-model.md`: added implementation assertions for source trace and answer-key isolation.

## Closing evidence

The F-003 generator creates a deterministic static pack and 24 mock seeds. SYS-011 and SYS-012 remain
scripted-security exceptions under SYN-SEED-01. No real tenant, live connector or external AI runtime
was used.

## Open task evidence

- T057 quality suite passed: 44 test files and 79 tests, lint, typecheck, build, and Graph scopes.
  The residency check passed with zero region problems and 12 catalogue processing-location warnings.
- T057 residency evidence follows convergence-feedback-1: run the non-strict residency check, because
  the 12 processing-location values belong in the human-owned integration catalogue.
- T061 remains outside F-003 implementation scope. The strict residency check reports 12 baseline
  catalogue entries with `<confirm tenant location>` and no agent may edit that human-owned register.
