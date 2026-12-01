# F-008 Implementation Notes

**Status**: in progress. Labels: **Observed** (run in this session) or **Inferred**.

## Gate conditions at the start of implement (T003)

| Condition | State | Evidence |
|---|---|---|
| G4 valid | Met | **Observed**: `check_gate.py --feature 008 --gate G4` passed (single-approver waiver WVR-001 noted) |
| T001: SYS-010 and SYS-011 list data class `general` | Met | **Observed**: `governance/semantics/integration-catalogue.yaml` lines 206 and 221 list `["general", "security"]` |
| T002: import rule for `packages/security-domain` | Met | **Observed**: `.dependency-cruiser.cjs` rule `security-domain-imports-nothing-outward` |
| OD-2: four CON-12 entries approved in the Graph permission register | **Not met** | **Observed**: `governance/standards/graph-permission-register.yaml` has no CON-12 / audit / labels entry |
| OD-3: each Graph fact in ADR-003 confirmed by a person | **Not met** | **Inferred**: no record of a confirmation in the repository; a person records it |
| OD-4: Spectral installed | **Not met** | **Observed**: `spectral` is not on the path and not in `node_modules/.bin` |
| OD-1: F-005 merged | **Not met** | **Observed**: no F-005 commit on `sdd/F-008`; `sdd/F-005` is a separate branch |
| F-004 authenticator merged | **Not met** | **Observed**: same; routes are exercised through the test-only authenticator (T070, T083) |

Consequences (from `tasks.md` stop conditions): T086 to T096 (CON-12 and the audit and labels mock) are held; Phase 8 (T104 to T107, T124) is held; T111's contract-lint step is held. Every other task goes ahead.

## Plan documents updated

- `specs/008-audit-labels-security-monitoring/data-model.md` (line 118: `reason=` changed to `refusal=`; T123)
- `docs/architecture/architecture.md` (lines 276 and 362: `reason=` changed to `refusal=`; T123)

## Other notes

- T004: `tsconfig.json` `include` gains `packages/**/*.ts`; `scripts/run-quality-checks.ts` lint path list gains `packages` so ESLint reads `packages/security-domain/`.

## How to read this change

(Written at T121.)
