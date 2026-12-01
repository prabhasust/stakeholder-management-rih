# F-003 Test Strategy

- Unit: deterministic generation, canonical serialization, name screening, prohibited identifiers, phone omission and world-fact validation.
- Contract: JSON Schema validation for pack and every mock seed, with backward-compatible additive changes.
- Simulation: F-002 mock loader consumes each seed; fault modes remain F-002-owned.
- End-to-end: generation, reconciliation and mock startup through the root command.
- AI: 60-question quality set, source trace, permission and injection sets for the approved build-time data-writing process.
- Security isolation: create a mock credential for run A, use it only with run A, reset or start run B, and prove that run B rejects the run-A credential.
- Answer-key boundary: scan logs and built package contents for answer-key values; fail if an answer, source reference or extraction value appears outside test/reviewer artifacts.
- FR-023 audit trail: every `WritingAuditRecord` includes `writingRunId`, `promptText`, `modelSetting`, `sourceFactIds`, `safetyDecisionIds`, `generatedOutput`, `handEdit`, `actorId`, `approvedBy` and `approvedAt`; fail the test if any field is absent or null.
- Failed-output change: a failed generated item must be either regenerated or hand-edited, and the changed run must record the new result plus the actor and approval metadata that caused the change.
- Catalogue reconciliation: derive the target count and target SYS/CON IDs from the approved integration catalogue; fail if the reconciled seed set contains an undeclared target or omits a catalogue target that qualifies for a seed under SYN-SEED-01.
- No sandbox or live test is required for F-003. Mock evidence does not prove real access, AI or report security.
- Test-first: every new FR maps to a failing test before implementation. Tests use no real person or production data.

## Minimum acceptance suite

| Trace | Test |
|---|---|
| FR-001/003/024, NFR-001 | Fixed config and seed produce identical hashes |
| FR-004/006/010 | Safety scan rejects real identifiers/domains and missing markings |
| FR-007/008 | Every seed reconciles to pack version and item metadata |
| FR-009/022 | Assistant answer key contains 60+ questions and required six-week case |
| FR-011/014 | Wider-backend data uses approved catalogue targets and filter plants |
| FR-015/020 | Working-friction and mess distributions are present |
| FR-017 | Showcase is blocked until review approval |
| FR-023 | Every required audit-trail field is present; failed output is regenerated or hand-edited only with a logged change |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| F-003 spec | Revised draft | `694a649f2e71` |
| Quality standard | 2.7.0 | `Not separately calculated` |
| Plan feedback 2 | 2026-12-01 | `Not separately calculated` |
