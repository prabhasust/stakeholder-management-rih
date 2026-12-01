# Specification Changes from Checklist Resolution

**Status:** Applied to `spec.md`. The spec was G2-approved (hash `91ec749c8a5c`); it now hashes to `f53cef76efd6`, so G2 is stale. A person re-approves the spec at the plan gate. The first table (checklist step) corrects statements the plan Observed to be false or records decisions already made. The second table records the product owner's decisions in `review/plan-feedback-1.md`, 2026-12-01.

| Checklist item | Change to `spec.md` | Where |
|---|---|---|
| CHK005 | SYN-SEED-04 coverage row: "refusal is existing behaviour" replaced by "refusal is not in the F-002 loader", with the reason (`loadMockSeed` does not compare `packVersion`, Observed in the plan) and the pointer to DEC-06 and F-036. The reason column no longer says the refusal is existing behaviour. | Scope coverage |
| CHK006 | SYN-PPL-01 coverage row: "was delivered by F-003" replaced by "no name list exists; F-048 adds one (DEC-08)". | Scope coverage |
| CHK007 | AI governance flag: "under waiver WVR-002" now reads "if plan decision DEC-01 confirms the waiver covers F-048; the content is not written before that". | Governance flags |
| CHK008 | A-04 changed from Assumption to Decided: Q14 option A, confirmed in the G2 approval note, product owner, 2026-12-01. A-02 is not changed; it is in `open-items.md`. | Assumptions |
| CHK002 | Reviewer note on Microsoft mocks: now cites the SDS §8.4 table "Where each Microsoft mock's seed comes from" (CON-01 to CON-12) and the G2 approval note. The wording of FR-002 is unchanged. | Reviewer notes |

## Changes made after plan feedback 1

| Plan decision | Change to `spec.md` | Where |
|---|---|---|
| DEC-13, CHK001 option A | FR-014: "every automated build and test" becomes "every automated build of the committed pack". FR-015: the pipeline rule applies to real lists; an invented stand-in list made at test run time is allowed in automated tests | Clarifications (D-G3-1), FR-014, FR-015 |
| DEC-14, CHK008 A and CHK029 B | FR-019: warning when the list date is older than an age the data designer sets, with a date and an age, never a name. A-02 changed from Assumption to Decided. Story 4 scenario 6 gains the warning | Clarifications (D-G3-2), FR-019, A-02, Story 4 |
| DEC-15 and DEC-16, CHK013 to CHK015 | FR-003: the engager bullet fixes E at 8 of the 12 Evoenergy accounts, top quarter hold at least 45%, at least 2 hold at most 2%. The stakeholder bullet says coarse at Local size. The over-time bullet gives the year-end rate as at most 20% of the average | Clarifications (D-G3-3, D-G3-4), FR-003 |
| DEC-17 | FR-018: a supplied-list report shows one total of rejections, never a count for each reason or form. Story 4 scenario 2 and the Key Entities line say the same | Clarifications (D-G3-5), FR-018, Story 4 scenario 2, Key Entities |
| DEC-01 | Governance flags, AI row: the waiver covers F-048, text amended on the base branch, same controls, no client sees the content before F-036 | Clarifications (D-G3-6), Governance flags |
| DEC-11 | P-01 changed from Proposal to Accepted; the glossary change is for a person before G5. Terms-used row updated | Assumptions, Terms used |
| Housekeeping | New Clarifications section "G3 decisions (plan feedback 1)"; `plan-feedback-1.md` added to Sources used | Clarifications, Sources used |

CHK022 (name pool) needed no spec change; it is a plan rule (DEC-12, TS-24).

## Proposals in the first version of this file that were not made

| Checklist item | Reason |
|---|---|
| CHK001 | Needed a person. Decided after plan feedback 1; see the table above. |
| CHK002 (source and enum) | The SDS §8.4 citation is correct, so `data-model.md`, `PL-ACCESS-EACH-MS` and `required-values.schema.json` need no change. |
| CHK004, CHK011, CHK012 | Settled in `data-model.md` §1.8, §2 and `contracts/name-screen-report.md`. FR-009 to FR-011 and FR-018 already say what is needed; the spec is unchanged by the checklist step (FR-018 changes later, for DEC-17). |
| CHK010 | Settled in `nfr-verification-plan.md` (NV-01 terms). The spec's "every mock that exists when this feature is built" already limits NFR-001. |
| CHK013, CHK014 | Needed a person. Decided after plan feedback 1 (FR-003 changed); see the table above. |
| CHK027 | The G2 note asked for the total in the plan, and it is there (`data-model.md` §1.6). |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/checklists/requirements-review.md` | This stage | not hashed |
| `specs/048-local-data-pack-at/review/plan-feedback-1.md` | Plan feedback 1 | `e65be5154cf5` |
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/approvals/048-local-data-pack-at/G2.yaml` | G2 | `0e874ca2e409` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
