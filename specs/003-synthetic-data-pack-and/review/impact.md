# Reviewer Impact: F-003 Spec Feedback

- Spec changes affect downstream planning: the integration touchpoints now name every data-holding mock target by SYS and CON catalogue ID.
- FR-011 to FR-014 add explicit pack and acceptance coverage for SYN-EXT-01 to SYN-EXT-05, SYN-PPL-01 to SYN-PPL-06, SYN-CHK-12 to SYN-CHK-14 and SYN-CHK-17 to SYN-CHK-18.
- The phone-field behavior and SYN-SAF-12 showcase gate require plan and test coverage before implementation.
- The existing plan, research, data model and contracts are not present in this feature directory. No downstream artifacts are invalidated in place; planning must account for the added requirements and target catalogue.
- Spec feedback 2 adds FR-015 to FR-024 and a complete Synthetic Data Specification v1.3 SYN-id coverage table. Planning must carry realistic-friction, visible-solved-problem, real-product redesign, at least-60-question, answer-key, writing-process and pack-version requirements.
- Wider-backend data-class decisions remain open to the product owner at G3 for CON-17 and CON-19 to CON-26.
- Spec feedback 3 sets the AI governance flag to Yes. Planning must include the E09 AI feature-safety assessment as required before G3.

## Plan feedback 1

The plan-feedback decisions do not change `spec.md`. They require plan.md, the JSON contracts, data-model.md, quickstart.md, test-strategy.md and threat-model.md to agree on the outside-AI writing process, named-person review boundary, catalogue target set, runtime pins and exact generation commands.

## Plan feedback 2

Plan changes align ADR-003 with the product-owner and security-waiver approval, including the F-036 client-approval and reviewer-sign-off conditions. The plan contradiction about build-time AI is removed. The Constitution Check now maps P1-P20 to gate-catalogue controls and identifies unresolved controls explicitly.

The threat model gains pass/fail criteria for prompt injection, source trace, answer-key isolation, cross-run credential rejection and payload-free logging. Test strategy gains a complete FR-023 audit-trail test, failed-output logged-change coverage and catalogue-derived reconciliation targets.

No `spec.md` change is required. Affected downstream implementation artifacts remain `plan.md`, `architecture/ADR-003-approved-build-time-writing-process.md`, `threat-model.md`, `test-strategy.md`, `quickstart.md`, `checklists/` and generated test and contract artifacts.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/003-synthetic-data-pack-and/review/spec-feedback-1.md` | Feedback 1 | `0cc3d7f7cc40` |
| `specs/003-synthetic-data-pack-and/review/spec-feedback-3.md` | Feedback 3 | `1b6f46ac5f6f` |
| `specs/003-synthetic-data-pack-and/spec.md` | F-003 spec-feedback-3 revision | `694a649f2e71` |
