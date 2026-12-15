# Independent review: plan gate

Pass: 4
Blocking findings: 0

Pass 4 checks the pass 3 findings and what the third revision changed (`review/plan-feedback-3.md`). I relied on the G0 and G1 records and did not run the G3 check. G2 is expected to be STALE (the checklist step refined `spec.md`); the person re-approves the spec at this gate. **Spec changes to re-approve:** `checklists/spec-changes.md` row 5 narrows FR-023, Story 5 sc. 2 and 3 and SC-005. Outside simulation, Suggest is refused in this build whatever sign-off is entered. This round did not touch `spec.md`.

Observed: I read the diffs of `architecture.md`, `clarifications-pending.md`, `test-strategy.md` and the G3 pack, searched `architecture.md` for the old wording, and compared the pack's hashes with `sha256sum`. The revision changed only those four files plus the feedback file; human-owned files are untouched.

## Pass 3 findings: fixed or not
| # | Finding | State |
|---|---|---|
| Blocking 1 | `architecture.md` S5 allowed Suggest outside simulation on typed text | **Fixed.** Lines 5187 to 5191 now say: in simulation the administrator records the sign-off, any empty part is 400 (SM-03), otherwise allowed and stored (SM-02); outside simulation 422 `privacy_sign_off_required` whatever is entered, nothing changes, refusal logged. No "present and non-empty -> allowed" wording remains. It matches SM-02/SM-03, the contract and T-SEN-07 |
| WF 1 | Pack hashes stale | **Partly fixed.** See Worth fixing 1 |
| WF 1b | Pack's list of spec changes should name row 5 | **Not fixed.** See Worth fixing 2 |
| WF 2 | Q4 note that plan feedback 2 narrowed the rule | Fixed: `clarifications-pending.md` line 89 |
| WF 3 | Order and scope of T-SEN-05/06/07 | Fixed: now in order, each says what it covers, with no overlap |
| WF 4 | Contract lint not run | Not fixed; accepted by the coordinator (T-CTR-01) |

## Blocking
None.

## Worth fixing
1. `governance/packs/020-ai-capture-inbound/G3-pack.md` section 2 hashes. Only `clarifications-pending.md`, `test-strategy.md` and `architecture.md` were refreshed, and those three now match `sha256sum`. These still differ from the files: `plan.md` (pack `544ba5834ae7…`, file `52dc3b520f06…`), `research.md` (`c361dce3d913…` vs `8c208cd8fa97…`), `data-model.md` (`14a5b46b9b13…` vs `c897e16b2084…`), the BFF contract (`357cc180f9a6…` vs `73d86277f663…`), `connector-specification-update.md` (`166d370766fe…` vs `f7452cc4b985…`), `threat-model.md` (`de2e62d3bcf1…` vs `8fd6aac977c8…`), `privacy-assessment.md` (`7f8d1cf7d5f0…` vs `ecf251a138cf…`) and `spec.md` (`2551466407ce…` vs `a56f837ce105…`). The feedback asked for the table to be regenerated. Fix: regenerate every row in one pass with `sha256sum`.
2. `G3-pack.md` section 6 (lines 96 to 102) lists spec-change rows 1 to 4 and says "No requirement, scenario or success criterion changes". That is false: row 5 narrows FR-023, Story 5 sc. 2 and 3 and SC-005. An approver who reads only the pack would re-approve the spec without seeing the narrowing. Fix: add row 5 and reword the closing sentence. It is not blocking only because this review and `checklists/spec-changes.md` both state it.
3. Contract lint is still not run (T-CTR-01, accepted by the coordinator). Keep it as an open item for the implement stage.

## Checked and found sound
- All five documents that carry the sentiment Suggest rule (spec, plan, data model, contract, system view in `architecture.md`) now agree: simulation records the sign-off and checks nothing beyond non-empty parts; outside simulation is refused in every case.
- The narrowing is stricter than the old spec text, so it does not weaken a control.
- T-SEN-05, T-SEN-06 and T-SEN-07 together cover no sign-off, the simulation record and log entry, an empty part, `auto`, and any sign-off outside simulation, each with a fail condition.
- The four compensating controls for DEC-F020-02 and the sandbox preconditions are unchanged.

## Assumed defaults and items for the approver
| Item | State | Contradicts a source? |
|---|---|---|
| Sentiment Suggest refused outside simulation in this build | Decided by the coordinator under DLG-001; spec narrowed (row 5) | No; stricter than FS-AIC-05, so approving the spec re-approves it |
| DEC-F020-16 | Open; a later feature defines the sign-off record | No |
| PA-01 to PA-05, OI-08, WVR-F020-01 | Open or owned, with gates | No |
| DEC-F020-14 (summary over 4,000 characters dropped) | Proposed | No |

Verdict: nothing blocks approval. Fix the pack (items 1 and 2) before the approver reads it, because it is the document they compare hashes against.
