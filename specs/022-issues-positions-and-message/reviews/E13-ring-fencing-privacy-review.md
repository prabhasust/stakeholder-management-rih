# E13 ring-fencing, residency and privacy review: F-022 plan gate
Blocking findings: 1

Reviewer: E13 v2.7.0, run read-only by a reviewer agent the coordinator arranged (plan feedback 1 asked for E13 at the next review pass). Branch `sdd/F-022` at `1a1b9a5`. **Observed** means read; **Inferred** means reasoned. Hashes are as recorded in the G3 pack, not recomputed. The coordinator re-read `spec.md:307`, `data-model.md:196` and `:201-204`, `data-classification-privacy-standard.md:26` and `G3-pack.md:84`, and they say what is quoted below.

## Blocking
**B-E13-01 | High | The restarted draft's named approver can read a discarded version's title, type and issue on existing routes.**
- **Where:** discarding copies the version's title, type and issue onto the position row (`data-model.md:196`, `:214`). The blank restart creates only a version (`data-model.md:201-204`), so the row keeps the discarded values, although the store already rewrites the row's `audience` at restart (`data-model.md:190`). After submit, the named approver joins the audience (`data-model.md:266`, `:269`). RS-20 then returns the row on generic read, list, change feed and export; only search is fenced (`record-store-delta.md:51`, `:58`). ADR-F022-01 justifies the copy with "only its audience can read", but the audience changes at restart and again at submit. G3 pack line 84 says nothing is copied.
- **Why it matters:**
  - FR-035: discarding "MUST NOT change anything a user who may not see it can observe, including the position's own details".
  - FR-019: a Discarded version is seen by no one. SC-006: "no sign of them". DEC-F022-13 (blank restart). P7.
  - **Inferred:** if the discarded issue is one the approver may not open, the row names a hidden record (FR-007).
  - Not Critical: nothing crosses the ring fence, the values are `general`, and no wording is exposed.
- The pass 3 option to "state that the row keeps them until approval" is not open to the plan, because it would override FR-035 in the G2-approved spec (A4 rule 1).
- **Fix:**
  - In the store write that creates the restarted draft, set the row's `title`, `positionType` and `issue` from that draft. Update `data-model.md` §2.1, §2.2 and RS-21 to match.
  - Correct ADR-F022-01, research R-20 and G3 pack line 84.
  - Extend T-DRF-08: plant a phrase in the discarded title and use a discarded issue choice. Assert the new approver finds neither by generic read, list, change feed, export or search.

## Worth fixing
| ID | Severity | Location | Finding | Suggested fix | Requirement ID |
|---|---|---|---|---|---|
| W-01 | Medium | `record-store-delta.md:78-82`, `:95-97`; `plan.md:450` | The refusal outside simulated mode is lifted once RS-20 to RS-24 and RS-26 exist. Proof that a refused direct write is recorded is only a [Confirm] item | Add it to the §4 lift condition and the §6 checklist: "a refused direct write and a refused action call are recorded with user, time and record, proven in sandbox" | FR-037, SC-009, P18 |
| W-02 | Medium | `privacy-assessment.md`; `D12-privacy-and-adm-assessment.md` | D12 lacks the per-surface table, the location and retention table, the prohibited-class tick, and the notice and find/correct/export items. Neither new table is listed for DC-10. A return comment "may mention people", but RS-26 forbids any change to it | Complete D12 §3, §4 and §6, list both tables for the DC-10 carrier, and ask the compliance owner how a comment is corrected | DC-09 to DC-11, NFR-PRV-05, NFR-PRV-06 |
| W-03 | Low | `spec.md:542`; `ring-fencing-residency.md:42-44` | REG-002 (location) and REG-006 (retention of the two tables) are not cited by ID | Cite both in D14 §4 and the D12 | E13 check 9 |
| W-04 | Low | `ring-fencing-residency.md:14`, `:20`; `test-strategy.md:33`, `:54` | `listEligibleApprovers` and `wording-to-use.ts` have grant tests but no refusal tests | Add 403 for a non-owner, 404 outside a never-approved position's audience, and nothing for a caller refused by scope or by clearance, to T-APR-02 and T-WORD-01 | FR-007, DC-05 |
| W-05 | Low | `issues-positions-bff.openapi.yaml:922`; `issues-positions-ui.md:75` | Masking the state of play is designed as a settings change, but no test names `issue.stateOfPlay` in `access.hiddenFields` | Add one settings-flip case to T-REC-01 or T-ISS-04, checking the issue page, person and organisation rows, search and Ask | P16, FS-ACC-05 |
| W-06 | Advisory | `ring-fencing-residency.md:38`; `WVR-002-build-time-ai-writer.md:8-11` | WVR-002 names F-003 and F-048 "once per feature"; manifest decision 4 covers the whole build | E09 or the product owner confirms the waiver covers F-022's new content | DC-13, P9 |

## On the open items (most restrictive option first)
- **PA-1, state of play `sensitive`, not masked.** A user who may open a General issue can see it, and the standard allows that: `sensitive` fields are shown within scope and clearance, and the standard's own example is "State of play on an issue" (`data-classification-privacy-standard.md:26`, `:38`). Only `opinion` fields are masked.
  - (a) Class it `opinion`, masked and every read logged. This is a spec change.
  - (b) **Recommended interim:** keep `sensitive`, add W-05's test, and add a field hint "where the issue stands, not views about a person". The compliance owner decides by G3.
- **Discarded values on the position row:**
  - (a) Reset the row from the restarted draft, and also withhold earlier change-history entries from users who join the audience later.
  - (b) **Recommended minimum:** the B-E13-01 fix, with the product owner accepting in writing that leftover history entries (action, user and time, with no values) remain.
  - (c) Keep the design: possible only by changing FR-035 and FR-019.
- **PA-4, nobody reads return reasons:**
  - (a) **Recommended now:** no signed-in reader through simulated and sandbox runs.
  - (b) Before G7: the compliance reviewer only, every read logged, never through Ask, export or the change feed. Corrections are made by appending a row. Retention under REG-006.
- **SC-009 / R3, a refused direct write gets no hub log entry:**
  - (a) **Recommended:** apply W-01, and have the mock write a `refused` access-log entry when RS-21 or RS-23 to RS-26 refuse a write, so T-AUDIT-01 warns early and the real store must match.
  - (b) If the real store cannot record a refusal, the product owner changes FR-037 and SC-009 or accepts the gap.
  - (c) Accept it for simulated mode only.

## Checked and found sound (Observed unless marked)
- Every new surface is in D14 §1 with its ring-fencing pack and probe entry, and the canaries are in place.
- RS-20 with `draft_audience` applies on read, search, change feed, history and export, and SCK-08 applies to Ask.
- A hidden record gets the same 404 as a missing one, a blocked action always gets one fixed reply, and a hidden link target gets the missing-id reply.
- Issue-interaction rows take the stricter level of their two ends.
- Every new field is classified, log entries hold no text, and there is no standing access for administrators, support or service identities.
- Residency: everything stays in Australia except the build-time writer (W-06).
- Mock results are labelled early warning only. REG-004 and REG-007 are not treated as decided.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `…/plan.md`; `…/data-model.md`; `…/research.md` | G3 candidate | `634b28a053f3`; `6a2330b95fee`; `175ea0b3e033` |
| `…/contracts/record-store-delta.md`; `…/privacy-assessment.md`; `…/ring-fencing-residency.md` | G3 candidate | `17b824fb449e`; `bdd0aa2874a2`; `50b739207b6f` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |

INJECTION-SUSPECT: none.
