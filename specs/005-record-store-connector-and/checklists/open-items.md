# Open items after plan gate feedback #1 (F-005)

**Ready for review.** All 51 items of `requirements-review.md` are ticked: each was settled by the product owner's decisions in `review/plan-feedback-1.md` (2026-12-01), and the product owner also holds the tech lead, architect, security lead and compliance owner roles under WVR-001. No checklist item is waiting for a decision. What remains is **actions a person still owes**, each with an owner and a gate. None of them is marked satisfied, and none changes a design file once done, except where stated.

The decisions themselves are in `plan.md` (Decisions and waivers, with owner and date) and, where they changed the spec, in `spec-changes.md`.

## Actions still owed

| # | Action | Item or decision | Owner | By | State |
|---|---|---|---|---|---|
| 1 | Record the record store's request limit and the peak load in the SYS-006 catalogue entry (human-owned), when F-036 needs it. Story 6 scenario 10 and P-RATE-01 have moved to F-036 and the spec, plan and test strategy are updated for that move | CHK038, DEC-F005-05 (Q6) | Architect | F-036 | Decided: moved to F-036 (tasks gate feedback #1) |
| 2 | Name the new backlog feature that builds the real Dataverse solution, the cross-record rules and the plug-in, before the first sandbox run | CHK047, DEC-F005-02 | Product owner | Next replanning (`review/replanning-items.md`) | Open |
| 3 | Name a later MVP feature for NFR-PRV-05 and DC-10 | CHK048, DEC-F005-12 (Q7) | Product owner | Next replanning | Open |
| 4 | Add NFR-DAT-10 to F-028's entry in `features.yml` (human-owned, outside this feature's folder) | CHK049 | Product owner | Next replanning | Open |
| 5 | Confirm the Dataverse facts against the vendor's documentation: API version, search shape, audit codes, request-id header, 404 for a hidden record, service-protection limits, associating twice. Each stays marked **[Confirm]** in `connector-specification.md` §11a until then; T085 lists them for the person who runs sandbox mode | CHK050, DEC-F005-15 (tasks gate feedback #1) | Architect (a person confirms) | Before the first sandbox run | Open |
| 6 | Align the glossary's `interaction_status` to the Functional Specification values (Draft, Confirmed); the contract already uses them | CHK051, P-04 | Glossary term owner | Before G5 | Open |
| 7 | Take the base branch (`chore/sdd-factory-setup`) into `sdd/F-005`: it holds `bdacbb6` (`public` for SYS-006) and `d08acd0` (a connector may import `connectors/shared/`). **Implement stops if the feature branch does not hold both** | DEC-F005-14, DEC-F005-09 | Tech lead | Before implement | Done: a person merged the base branch (**Observed**: both commits are ancestors of HEAD); T001 re-checks it |
| 8 | Review the lock file for the three packages, installed with exact pins (`yaml` 2.8.0 ISC, `ajv` 8.17.1 MIT, `ajv-formats` 3.0.1 MIT) | DEC-F005-07 | Tech lead | G5 | Open |
| 9 | Re-approve `spec.md` (changed after G2; changes in `spec-changes.md`) | Plan gate | Product owner | This gate | Open |

## Reviewer notes carried for the approver

- **AI suggestion's suggested value** (DEC-F005-03): R-11 recommends "the class of the target field". The contract marks it `x-data-class: by-target-field`, resolved per (table, column) from the canonical model and fixed for each target field, so CHK003 option A (a class fixed by the field) still holds. T-CLS-01 allows this one exception and T-CLS-02 tests it. If the approver prefers one fixed class for the field, say so and the contract, data model and tests change together.
- **Delete in the records mock**: kept, not removed. FR-030 and the baseline (SIM §5.16, Records row) require the mock to delete, and T-MCK-01 and the new T-MCK-07 test it, so a test needs it. It has a 503 and RS-09 applies (spec "Clarifications" reviewer note).
- **FR-005 and the spec**: the feedback named SC-004; FR-005's "saved exactly once or not at all" had the same problem and is reworded the same way (`spec-changes.md` row 6).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/005-record-store-connector-and/review/plan-feedback-1.md` | Plan gate feedback #1, 2026-12-01 | `f03d702b93d1` |
| `specs/005-record-store-connector-and/checklists/requirements-review.md` | 2026-12-01, all ticked | `57863bf53050` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
