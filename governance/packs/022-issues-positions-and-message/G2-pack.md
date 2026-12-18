Needs input

# G2 pack — F-022 Issues, positions and message library — prepared by agent for human review

Addressed to the product owner (one person under waiver WVR-001). Revision 3, 2026-12-08, after spec gate feedback #2.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/spec.md` | `a09a91dedfbfdc4e9550de26e92871979bafeef0e30691ad22d8dbe236fe2b78` |
| `specs/022-issues-positions-and-message/checklists/requirements.md` | `bbbd5c57b98cc4d37154a1dc5cfbe09eb664dc73d5a7024484adf81fa72bc61a` |
| `specs/022-issues-positions-and-message/clarifications-pending.md` | `f89f07c6242d523cb4767b177c2d5a91cd5ef2d8079e00d3c8be0433833ea56a` |
| `.specify/feature.json` | `45b7f11cfde7d603103cbfea1c1174a8fe4c48e653ce4ab2228ccdfcfbf57241` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Three things to look at first

1. **One case still has no way out (Q8).** If the named approver is no longer eligible and the owner cannot act either, the version stays In review and the position cannot be retired. No new right was added; confirm that, or pick option B.
2. **One point of feedback #1 is not applied as written.** Seeding v4 as a Draft conflicts with SYN 12.1 step 7 ("Pricing position v4 in review"). v4 stays In review; the showcase plays return, submit, approve. See the Reviewer note in `spec.md`.
3. **Delegation.** Both rounds of feedback cite DLG-001, but `governance/decisions/agent-delegation.yaml` in this checkout does not list F-022 in `features_named`. DLG-001 also excludes changes to security controls and data handling, and these decisions change access rules. Two of them give a right: the S&E Lead's discard of a Draft (F1) and the owner's return to Draft (F2). Please confirm them yourself before a G2 approval is recorded.

## 3. Summary in five lines

- **Issues** (four types) with a state of play, linked to people with roles, interactions and positions; state of play shows on linked record pages.
- **Message library** with basic approval: one eligible approver named only by the owner, no author ever approves, content frozen In review, approved versions locked and numbered.
- **Status per viewer**: a position with approved wording shows Approved to all; only those who may see the open draft see a "v4" marker.
- **Drafts**: private on every route including Ask; nobody who cannot see an open version changes its position; an S&E Lead may discard a Draft unread; the owner returns a version whose approver cannot decide it.
- 6 stories, 38 FRs, 4 NFRs, 12 success criteria; the plan must raise 7 changes to F-005, F-006 and F-028.

## 4. Trace coverage

**Inferred** (read while writing, not by script): the spec's coverage table has a row for the baseline IDs it cites. Revision 3 adds no baseline ID; FR-038 is added to the rows it serves. Out of scope is unchanged: Release 2 approval routing and message guard; notifications (F-032); steward list (F-031); load tests (F-036); Pilot pack figures.

## 5. Review results

- Independent review pass 2 (`reviews/spec-review.md`) found 1 blocking point (B5) and 4 others. Feedback #2 decides all five; revision 3 applies them.
- **Observed**: `clarifications-pending.md` ends `assumed=3 open=0`.
- **Not run**: an independent review of revision 3; `check_gate.py --gate G1` and `--baseline` (applying feedback is not a gated stage); the traceability script; build, test, lint (no code changed).

## 6. Open items and assumed defaults

| Item | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q5 (rest) Who retires; is it final | A user who may update, not via the approver right; final | Retired wording cannot return by mistake | FR-021 and the retired case |
| Q7 Stuck Draft of a never-approved position | No route; it stays hidden | Reveals nothing about hidden drafts | B adds a list for S&E Leads |
| Q8 Neither approver nor owner can act | Nobody else may; it stays In review | Adds no right | FR-034, FR-038, Story 3 sc. 20 |

Also open: OI-F022-01 (a Relationship Owner creates no positions here); proposals P-01 to P-05 (P-04 reworded: only the owner changes a Discarded position); WVR-PERF-01 record pending in `governance/decisions/`; FS O4, the client decision on who approves, needed by G7.

## 7. Changes since the last revision

There is no earlier approval. Revision 3: FR-038 is new (owner's return to Draft); a version In review is never discarded; no change to a position by a user who cannot see its open version; a Discarded position status; the return comment goes to owner and authors only; "content" defines authorship.

## 8. Agent self-check

- Edited only the feature folder and this pack. No human-owned file, no commit.
- A temporary helper script was written in the feature's `review/` folder; running it needed approval, so it was removed unrun and the edits were made with the editor.
- Stop events: none.
- INJECTION-SUSPECT: none.

## 9. Recommendation (agent's recommendation, not a decision)

Decide Q8 and confirm the two rights in section 2, then send revision 3 to an independent review before approving.

Waiting for human decision on G2.
