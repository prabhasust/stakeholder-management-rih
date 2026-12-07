Needs input

# G2 pack — F-040 Azure Integration Services Connector — prepared by agent for human review (revision 4: spec change raised at the plan gate)

You approved this spec on 5 December 2026 (`a152ad182385`). Your plan-gate decision of 8 December changed it, so it needs your approval again before G3.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | `9975a6e7c9988522183a06297c17758488373c6eb2381f622be7c159bf13d143` |
| `specs/040-azure-integration-services-connector/checklists/spec-changes.md` | `9af39761a1fedf5ae3fc2c22199e2f0e394421f47bb0613198a65f4bd7f8ccf8` |
| `specs/040-azure-integration-services-connector/checklists/requirements.md` | `35ebb23daa67e50c80cbee941cfbe097fea5f25b6825abbaffe2c6e42c57c8b0` |
| `specs/040-azure-integration-services-connector/clarifications-pending.md` | `a616e4542604f7230506a2144a78f4dfc7f8fe334711c239627cb4826bdeb4e7` |
| `specs/040-azure-integration-services-connector/review/impact.md` | `a667e643b7f9923a54466216199ce7efd1df4350e3e279dfbeb6a27d179b7f72` |
| `.specify/feature.json` | `9eb775ffb12905582f54c28f2a4bb85b2fa2c52bb75de231a1af9de5036eb940` |

Hashes from `check_gate.py --hash` (**Observed**, after the last edit).

## 2. What changed since your approval

Full list: `checklists/spec-changes.md`. Source: `review/plan-feedback-1.md` (feedback 2 has the same text).

| Change | Before | Now |
|---|---|---|
| Records a message may be about (FR-009, OI-05 (c)) | Network, seed only | Outside every ring-fenced scope (hub-wide), General or Sensitive; the connector enforces it too |
| Data classes (OI-04) | Open | `general` only; nothing sent until a person records it in the catalogue |
| Seed records (FR-023) | Existing pack records | The generator adds hub-wide synthetic records; existing SYN §9 volumes unchanged |
| Seed count (FR-025, SC-006) | 95 to 105 | **Exactly 18** (6 due soon, 6 overdue, 2 submitted, 1 approved, 1 returned, 2 escalated) plus 2 fixtures |
| Malformed message while no class is approved (FR-004) | Held aside as "malformed" | Reported and given back; the service holds it aside as "too many deliveries" |
| Pack version (FR-024) | Minor above the base at plan start | Next free minor at merge |

**Please check**: 18 is well below the pilot volume of 100 in SYN §8.3. SYN marks that figure [Proposed], and your decision asked for the range to be restated to what the added records give.

## 3. Trace coverage

Every requirement and success criterion keeps its ID. No ID was added or removed. The coverage table's rows for SYN §8.3 and SYN-CHK-08 were reworded. Other coverage is as in your approved revision.

## 4. Review results

- **Observed**: `[NEEDS CLARIFICATION]` markers in `spec.md`: 0 (no open question is parked).
- **Not run**: an independent review of the changed spec.
- **Observed**: `check_gate.py --gate G2 --feature 040` reports G2 STALE for `spec.md`, which is expected until you re-approve.

## 5. Open items

OI-02 (permission), OI-03 (sandbox region), OI-06 (limits for SYS-020), the catalogue entry for OI-04, and applicability of REG-001, -002, -009 and -010. None is decided by this approval.

## 6. Recommendation

**Agent recommendation, not a decision**: re-approve. Each change is the more restrictive choice you gave.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/040-azure-integration-services-connector/review/plan-feedback-1.md` | Feedback 1 | `0b2c193d2a7d` |
| `specs/040-azure-integration-services-connector/review/plan-feedback-2.md` | Feedback 2 | `ac8fc5623775` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |

Waiting for human decision on G2.
