# Independent review: plan gate

Pass: 2
Blocking findings: 1

Pass 2 checks the ten items of `review/plan-feedback-1.md`, what the fixes changed, and the pass 1 findings. It does not re-review text that did not change. I relied on the G0 and G1 records and did not run the G3 check. G2 is expected to be STALE (checklist step refined `spec.md`; first item of pass 1 still applies).

Observed: the hashes in the G3 pack for `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, the BFF contract and `architecture.md` match the files now. I did not recompute the other rows. I did not parse the contracts or run Spectral (deferral accepted by the coordinator, feedback item E12-01).

## Feedback items: fixed or not
| # | Item | State |
|---|---|---|
| 1 | RS-24b same-confirm target, test | Fixed: `data-model.md` §3.3, T-LOG-10, T-07 |
| 2 | F-008 event on each refused write, test | Fixed: RS-24e, T-LOG-11, R-03 (see worth-fixing 1) |
| 3 | T-SBX-03 precondition, enforced like CON-11 conditions | Fixed: `CON11_LOG_WRITER_CONTROL_VERIFIED`, T-MODE-01, test-strategy sandbox preconditions |
| 4 | No correction or delete reconciled with PA-02 before sandbox | Fixed: OI-08, PA-02, data-model "Corrections" |
| 5 | E09-01 web search off, knowledge sources limited (NFR-AI-04) | Fixed: connector update §12, T-SBX-02 |
| 6 | E09-02 Suggest refused until DEC-F020-16 closed; sign-off checked against a released record | Applied, but see Blocking 1 |
| 7 | E09-03 NFR-AI-12 approval before sandbox | Fixed: `CON11_NFR_AI_12_APPROVED`, T-MODE-01 |
| 8 | PA-01 to PA-03 in the decisions table; E09 again at G5 | Fixed: plan decisions table |
| 9 | Fallback needs a new ADR, E09 and E12 again | Fixed: ADR-F020-03, connector update, plan |
| 10 | A-08 to A-05; token-exchange failure and 401 path in S1 | Fixed: connector update, `architecture.md` §20 S1 |

## Blocking
- `data-model.md` SM-02 (line 267), `plan.md` line 17, `connector-specification-update.md` line 124, contract `privacySignOff`: the sentiment gate now requires that `reference` "matches a released sign-off record held in the sign-off register the hub reads (a record with a released status, the same signer and date)". No such register exists in the plan. Nothing defines its table or source, its owner, what "released" means, how the hub reads it, or the fixture T-SEN-07 uses. The spec says the opposite: "the sign-off is recorded by the administrator", with no external actor (spec line 530; FR-023; Story 5 sc. 3; SC-005). An implementer cannot build this check without inventing a data source, and the spec still describes the older behaviour. Feedback item 6 asked for a check against a released record, but it did not define the record. This leaves undecided something a person must decide. Fix: either (a) define the register in `data-model.md` (table or setting, columns, status values, who releases a record, which service reads it, a seed row for T-SEN-07) and list it as a new entity, or (b) with the product owner's agreement, narrow SM-02 to the smallest thing that can be built: the reference must match an entry in a configured list of released references that a person maintains, outside the administrator's reach. In both cases record the change to FR-023, Story 5 sc. 3 and SC-005 in `checklists/spec-changes.md`, so the approver re-approves the spec with this tightening visible. The gate on DEC-F020-16 is stricter than the spec and is sound, but it should be visible there.

## Worth fixing
1. RS-24e (`data-model.md` line 155): "every write the writer is refused" does not say whether a refused user-token write on `srih_aisuggestion` (RS-24a) raises the event. T-LOG-11 lists only the writer's refusals. Say which, and add a test for a user-token attempt if it is included.
2. `CON11_SENTIMENT_CLASS_DECIDED` and `CON11_LOG_WRITER_CONTROL_VERIFIED` are named like CON-11 connector settings, but the first is read by a BFF rule (SM-02). Say which component reads it and where it is declared.
3. `threat-model.md` lines 34 and 35: T-07 and R-03 sit between T-02 and T-03, so the table is out of order. Move them.
4. Pass 1 worth-fixing items, none changed by this revision, so still **not fixed**: (a) "discarded unlogged" against the AI query entry for `discarded_item_closed` (contract, spec FR-008, data-model §1.4, T-WAIT-02); (b) `accepted` against `AcceptedCommitment` requiring a non-null owner and due date, so a vague-date draft can only be `edited`, with no T-CNF-02 case; (c) `uniqueItems` on `ConfirmAiPart.outcomes` does not enforce one outcome per `valueId`, so add a duplicate test; (d) contract lint not run (P5, accepted by the coordinator, T-CTR-01); (e) the P8 PASS wording is now followed by the E09 result, which is better. Items (a) to (c) can change what is built, but each has an obvious reading, so I left them as worth fixing.

## Checked and found sound
- The decision is recorded as decided (DEC-F020-02, option 1, 10 Dec 2026). WVR-F020-01 is left for the product owner to file, and the agent does not file it, as required. The plan and the ADR agree on this.
- The four compensating controls appear in the data model, threat model, test strategy, ADR and waiver draft consistently. The sandbox preconditions are enforced in code and tested in T-MODE-01.
- Open items PA-01 to PA-05, OI-08 and E09 at G5 each have an owner and a gate. E09 and E12 are shown as run, and the conditions are applied. Option 3 stays the fallback only if the waiver is withdrawn.
- The `architecture.md` change adds the token-exchange failure and 401 and 403 paths, with no fallback to a service identity.
- Human-owned files are untouched. Only plan documents, the pack, the architecture document and review notes changed.

## Assumed defaults and items for the approver
| Item | State | Contradicts a source? |
|---|---|---|
| WVR-F020-01 | Decided yes; the product owner files it | No |
| DEC-F020-16 | Open; Suggest outside simulation refused until closed | Stricter than spec FR-023; see Blocking 1 |
| PA-01 to PA-05, OI-08 | Open, owned, with gates | No |
| DEC-F020-14 (summary over 4,000 characters dropped) | Proposed, from pass 1 | No |

Verdict: one round more, for Blocking 1 only.
