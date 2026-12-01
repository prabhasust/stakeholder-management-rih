# Feedback impact

**Feature:** F-002 connector framework and mock

**Gate:** Spec and plan

The approved product-owner decisions affect the following existing feature artifacts:

| Artifact | Impact |
|---|---|
| `spec.md` | Updated clarification session, startup, run isolation, F-001, storage, caller identity, requirements and acceptance scenarios. Feedback #2 added exact baseline fault behaviors and named FR-002 configuration sources and verification. |
| `clarifications-pending.md` | Replaced open and assumed statuses with the five approved decisions D-01 to D-05. |
| `checklists/requirements.md` | Marked clarification and requirement-completeness checks complete and recorded the storage/persona decisions and feedback #2 test requirements. |
| `ring-fencing-residency.md` | Updated in-memory storage, mock-token persona identity and resolved the local-storage clarification; the mock remains synthetic and early-warning-only. |

The plan-gate feedback affects these existing plan artifacts:

| Artifact | Impact |
|---|---|
| `spec.md` | FR-017 now separates the F-002 local suite from the F-011 shared Australian host; shared-host work is not satisfied by F-002. |
| `plan.md` | Added product-owner decisions CHK021, CHK022, CHK025, CHK029, CHK030, CHK033, CHK035, CHK036, CHK037, CHK043, CHK046, CHK048, CHK057 and CHK059, plus matching test obligations. |
| `contracts/mock-control.openapi.yaml` | Added bounded operation inputs, authentication and forbidden responses, and 429 `Retry-After` behavior for every operation. |
| `threat-model.md` | Added operation-specific create, reset, fault and status threats with wrong-persona, wrong-run, unauthenticated and real-credential refusal tests; TM-09 and TM-10 state proposed defaults and test coverage. |
| `cost-model.md` | Marked F-002 local-only scope as no recurring cost and the product owner as cost owner. |
| `test-strategy.md` | Added matching tests for all plan-gate decisions and the mock-control security matrix. |
| `checklists/requirements.md` | Tick-marked the resolved checklist items. |
| `checklists/open-items.md` | Emptied all unresolved plan-gate items. |
| `checklists/spec-changes.md` | Confirmed no `spec.md` changes were made. |
| `research.md`, `data-model.md`, `ring-fencing-residency.md` and `architecture/architecture.md` | Aligned deferred shared-host scope, request identifiers and mock persona decisions with plan.md. |

No downstream `spec.md` change is required.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/002-connector-framework-and-mock/review/spec-feedback-1.md` | 2026-12-01 | n/a |
| `specs/002-connector-framework-and-mock/review/spec-feedback-2.md` | 2026-12-01 | n/a |
| `specs/002-connector-framework-and-mock/spec.md` | Feedback-applied draft | `ea12fb441820` |
| `specs/002-connector-framework-and-mock/clarifications-pending.md` | Feedback-applied | `f200fffe7f76` |
| `specs/002-connector-framework-and-mock/checklists/requirements.md` | Feedback-applied | `6cc894ef871c` |
| `specs/002-connector-framework-and-mock/ring-fencing-residency.md` | Feedback-applied | `13cb278946b0` |
| `specs/002-connector-framework-and-mock/review/plan-feedback-1.md` | 2026-12-01 | n/a |
