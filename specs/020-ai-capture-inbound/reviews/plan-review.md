# Independent review: plan gate

Pass: 3
Blocking findings: 1

Pass 3 checks the five items of `review/plan-feedback-2.md`, what the fixes changed, and the pass 2 findings. It does not re-review text that did not change. I relied on the G0 and G1 records and did not run the G3 check. G2 is expected to be STALE (the checklist step refined `spec.md`); the person re-approves the spec at this gate. **Spec changes to re-approve:** `checklists/spec-changes.md` row 5 now narrows FR-023, Story 5 sc. 2 and 3 and SC-005. Outside simulation, Suggest is refused in this build whatever sign-off is entered. The spec diff (`spec.md` lines 134, 135, 318, 398) matches that row.

Observed: I read the diffs of the revision and grepped every plan document for the removed wording. I did not parse the contracts or run Spectral (deferral accepted earlier, T-CTR-01).

## Pass 2 findings: fixed or not
| # | Finding | State |
|---|---|---|
| Blocking 1 | Undefined released sign-off register | Fixed in `data-model.md` SM-02/SM-03, `plan.md` line 17, `connector-specification-update.md` line 124, the contract (`privacySignOff`, `privacy_sign_off_required`), `research.md`, `privacy-assessment.md`, `threat-model.md`. T-SEN-07 now tests any sign-off, outside simulation, refused. **But see Blocking 1 below: `architecture.md` S5 was not updated.** |
| WF 1 | RS-24e and a user-token write | Fixed: `data-model.md` RS-24e, T-LOG-11 |
| WF 2 | Who reads the `CON11_` settings | Fixed: connector update line 123 (start-up check in `connectors/assistant/`; the BFF reads neither). `CON11_SENTIMENT_CLASS_DECIDED` is removed |
| WF 3 | Threat model order | Fixed: T-07 and R-03 now sit in order |
| WF 4a | Discarded unlogged against the AI query entry | Fixed: data-model §1.4, contract, plan, T-WAIT-02 (no suggestion row, exactly one AI query entry) |
| WF 4b | Vague-date draft can only be edited | Fixed: contract, plan AC-03, T-CNF-02, T-CNF-05, T-DRF-02 |
| WF 4c | Duplicate `valueId` | Fixed: plan AC-02, contract, T-CNF-04 |
| WF 4d | Contract lint not run | Not fixed; accepted by the coordinator (T-CTR-01) |

## Blocking
- `docs/architecture/architecture.md` S5, lines 5186 to 5188 (sentiment field mode change): the flow still reads "otherwise privacySignOff {signer, date, reference} present and non-empty -> allowed; stored on the row (SM-02)". That allows Suggest outside simulation on typed text alone. It contradicts SM-02/SM-03, the contract, the spec change and T-SEN-07. It is the system view that the plan names for this flow, and an implementer or the security lead reading it would build the control the feedback removed. Fix: change S5 to: simulation environment -> allowed, with the sign-off recorded and not checked; otherwise -> 422 `privacy_sign_off_required` whatever is entered, nothing changes, refusal logged (SM-03). Add the outside-simulation refusal to its failure paths.

## Worth fixing
1. `governance/packs/020-ai-capture-inbound/G3-pack.md` hashes are stale. `plan.md`, `data-model.md`, `research.md` and the BFF contract differ from the pack's table now (for example `plan.md` is `52dc3b520f06…`; the pack records `544ba5834ae7…`), and `architecture.md` will change with the fix above. Regenerate the table after the last edit, so the approver compares true values. The pack's list of spec changes should name the row 5 narrowing too.
2. `clarifications-pending.md` line 85 (Q4 option A) still describes the old rule ("refused unless a privacy sign-off is recorded"). It is the record of the question, so it is not wrong, but add a note that plan feedback 2 narrowed it.
3. `test-strategy.md` lines 92 to 94 list T-SEN-05, T-SEN-07, T-SEN-06 out of order, and T-SEN-05 and T-SEN-07 overlap. Reorder, or say T-SEN-05 covers the simulation versus sandbox split and T-SEN-07 covers the "any sign-off" cases.
4. Contract lint is still not run (P5, accepted by the coordinator).

## Checked and found sound
- The new SM-02 is the smallest thing that can be built. It needs no register, no new setting and no new data source. The "empty part in simulation is 400" rule (SM-03) is stated and tested (T-SEN-06).
- Spec, plan, data model, contract, privacy assessment, research and threat model agree on the narrowed rule. The narrowing is stricter than the old spec text, not weaker, and `spec-changes.md` shows it for re-approval.
- The four compensating controls for DEC-F020-02 and the sandbox preconditions from pass 2 are unchanged and consistent. The decision is recorded as decided; the product owner files WVR-F020-01.
- Human-owned files are untouched by the revision (the diff shows only `specs/020-ai-capture-inbound/` files).

## Assumed defaults and items for the approver
| Item | State | Contradicts a source? |
|---|---|---|
| Sentiment Suggest refused outside simulation in this build | Decided by the coordinator under DLG-001; the spec is narrowed (row 5) | No; stricter than FS-AIC-05, so approving the spec re-approves it |
| DEC-F020-16 | Open; a later feature defines the sign-off record | No |
| PA-01 to PA-05, OI-08, WVR-F020-01 | Open or owned, with gates | No |
| DEC-F020-14 (summary over 4,000 characters dropped) | Proposed | No |

Verdict: one small round more, for Blocking 1 (one flow in `architecture.md`). Then regenerate the pack hashes.
