# Changes made to `spec.md` after G2 approval (F-007)

**Ready for review.** The spec was approved at G2 on 2026-12-03 at `9c2cb59cfb5a` with a note "Carry into the plan" (`governance/approvals/007-document-store-connector/G2.yaml`). Rows 1 to 7 apply that note and nothing else; rows 8 to 10 apply plan feedback 1. The current spec hash is in the plan's and the G3 pack's Sources tables; the spec is re-approved at G3. `check_gate.py --gate G2` reports G2 as STALE after these changes; that is expected at this gate (the F-005 precedent, `specs/005-record-store-connector-and/reviews/plan-review.md`). No requirement was dropped or loosened.

| # | Where in `spec.md` | Change | G2 note item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 1 | Header, Status; "Gate status" | "Draft, for review at G2" replaced by the G2 approval and a pointer to this file | — | The spec's own text contradicted the approval |
| 2 | Clarifications: new section "G2 approval note" | Records that Q1 and Q3 to Q8 are confirmed (a person's decision) and lists where items 1 to 4 are applied | 1 to 4 | The spec holds the decisions it applies |
| 3 | FR-006; Story 2 scenarios 4 and 7; Edge Cases (two bullets) | A move across scopes runs in the order copy, CON-12 `applyLabels` on the new item, removal of the old item. A failed label call or removal leaves the old item as the one place and the new item unreachable; the move is not complete. Scenario 4's "moved, label not applied" now applies to a move within one library only. **Tightened** | 2 | Before, a failed label call after a cross-scope move would have been "moved, label not applied" with the new item reachable; the note forbids that |
| 4 | FR-035; Story 1 scenario 11; SC-013 | "Label not applied" applies to a store and a move within one library; across scopes a failed label call is a move not complete. **Tightened** | 2 | Same as row 3; the three places must agree with FR-006 |
| 5 | FR-003 | The parent record's scope and sensitivity are read by the calling hub service through CON-08 on the server and passed to CON-05; nothing comes from the browser; CON-05 adds no call to CON-08. **Tightened** (states where the value comes from) | 3 | The spec named the parent but not where its values come from, which is a trust question (threat model S-03) |
| 6 | "Assumptions and proposals" | The separate Q8 row is removed; the combined row "Q1, Q3 to Q8" now reads "Default, confirmed at G2" and keeps Q8's statement | 4 | Asked for by the note |
| 7 | "Sources used" | Adds `review/spec-feedback-2.md`, `review/impact.md` and `G2.yaml`; the review row now names pass 3 (current) with its hash | 1 | Asked for by the note |

## Changes made after plan feedback 1 (2026-12-03)

Plan feedback 1 (`review/plan-feedback-1.md`) accepts rows 1 to 7 above and re-approves them, and decides option (a) for the move that fails after the old item is removed: ring-fencing first, a file may be in no reachable place for a short time, never in two. Rows 8 to 10 apply that decision. **Tightened** means a rule is stricter; none loosens an approved requirement, but row 8 **replaces** the approved wording "never in neither" with the decided held state.

| # | Where in `spec.md` | Change | Feedback item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 8 | Story 2 scenario 5; Edge Cases (move fails part-way) | "In exactly one folder, never in both and never in neither" becomes: never reachable in both folders; in no reachable place only in the held state (promotion failed after the old item was removed), where the hub shows the record as "moving", the move is repeated automatically with back-off within 840,000 ms then raised as `IncompleteMove` (F-008 event, F-006 alert), and no route returns the held item | 1 | The approved text said "never in neither"; the decision accepts a short held state |
| 9 | Story 2 scenario 7; FR-006 | The retry is no longer left wholly to F-006: the connector repeats automatically within 840,000 ms and then raises; FR-006 adds that a repeat tells "removed by an earlier try" from "wrong reference" by the move's own journal entry, never by a 404 alone; the "exactly one folder at every point" sentence is replaced by "never reachable in both" | 1, 2 | Changes who owns the first retry (the connector, not F-006) |
| 10 | SC-004; OI-04 (c); new Clarifications section "Plan feedback 1" | SC-004 states: at no step reachable in both; in neither only in the held state with status "moving"; the automatic repeat completes the move. OI-04 (c): F-006 holds the `IncompleteMove` and the alert; the automatic repeat is the connector's | 1 | The measure and the open item must match rows 8 and 9 |

## Changes made after plan feedback 2 (2026-12-03)

Plan feedback 2 (`review/plan-feedback-2.md`) re-approves rows 1 to 10. One row is added.

| # | Where in `spec.md` | Change | Feedback item | Why it could not be settled in the plan alone |
|---|---|---|---|---|
| 11 | OI-05 | The label tests no longer fall back to a stub of `applyLabels` and `readLabels`, nor to the F-008 branch: F-008 merges first and F-007 is built against its merged contract and labels mock. **Tightened** (removes a fallback) | 3 | The spec's own open item described the stub the feedback removes |

Items 3 to 7 of plan feedback 1 change no line of the spec: the delete guard (3) is in ADR-003, the port contract and T-MOV-11; contract lint (4) is in the plan's Constitution Check and the pack; the F-008 order (5), CR-F007-01 contract versions (6) and the confirmed defaults (7) are in `plan.md`.

**Not changed, on purpose**: the words "(assumed - pending review)" stay against each default in the body, with the Clarifications note saying they are confirmed. Rewriting every occurrence would be a larger edit than the note asks for.

Related files changed in this feature's directory, not the spec: every plan-stage file listed in `plan.md` "Project Structure", and `docs/architecture/architecture.md` (F-007 section).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/approvals/007-document-store-connector/G2.yaml` | 2026-12-03 | `0120f0e3a905` |
| `specs/007-document-store-connector/spec.md` as approved | G2 | `9c2cb59cfb5a` |
| `specs/007-document-store-connector/review/plan-feedback-1.md` | 1 | see pack |
