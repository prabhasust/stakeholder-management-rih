# Independent review: spec gate

Pass: 3

Blocking findings: 0

## Blocking

None.

**Zero blocking findings does not make this gate delegable.** The product owner needs to take it. `governance/decisions/agent-delegation.yaml` does not list F-022 in `features_named`. It also does not delegate changes to security controls or data handling, and this spec changes who may see and act on records. The coordinator agent should not record G2.

## Worth fixing

- `spec.md` Q8 (line 41), FR-038 and the "reclassify" Edge Case (line 217), with `clarifications-pending.md` Q8: the stated effects of Q8 are incomplete. They say the position gets no new version and cannot be retired. Under the new FR-033 rule, its scope and sensitivity also cannot be changed, except by an author who can see the version and holds the update right. With no such author, nobody can tighten the classification of the approved wording that stays in use. The same block applies for a while to any version In review: the S&E Lead's discard in the Edge Case works only on a Draft. Fix: say this in Q8 and in the Edge Case, so the product owner chooses between options A and B knowing it.
- `spec.md` Story 3 sc. 18 (line 133): the new wording "or one whose open version the user may see" also applies to the second half, "a new Draft version holds the change". With a version already open, that contradicts one open version at most (FR-014), and with a version In review it contradicts the freeze (FR-020, sc. 14). Fix: keep the open-version case for scope and sensitivity only. For title, type or issue, say that the change goes into the open Draft (owner or author only) and is refused while In review.
- `spec.md` FR-014 fourth bullet and FR-019: "its only version Discarded" does not cover a position whose owner starts a new draft (P-04) and discards that one too. Fix: say "every version Discarded", and say whether authors of any discarded version, or only of the latest, still find the position.

## Earlier findings (pass 2)

| Finding | Result |
|---|---|
| B5 first version In review stuck for good | Fixed (FR-038; Story 3 sc. 19, 20; FR-030 item 5; first Edge Case; Q6). The case where the owner cannot act either is now stated openly as Q8 |
| Changes to a position by a user who cannot see its open version; sensitivity raised during review | Fixed (FR-020, FR-033; Story 4 sc. 5; second Edge Case). See the first two items above |
| "content" against "wording" in Terms and A-04 | Fixed |
| Status of a never-approved position whose only version is Discarded | Fixed (FR-014; Story 4 sc. 9). See the third item above |
| Return comment shown to the approver | Fixed (FR-017) |

## Checked and found sound

- `check_gate.py --gate G1` and `--baseline` pass (run in this review; the G2 pack lists them as not run).
- All four hashes in the G2 pack match the files.
- FR-038 agrees with FR-014, FR-016, FR-034, SC-003, the Key Entities, the data classification table and the list of changes to earlier features.
- The Discarded position status is carried into FR-025, the Key Entities and the F-005 schema change.
- No `[NEEDS CLARIFICATION]` marker is left. The three assumed defaults are in `clarifications-pending.md` with options.
- Keeping v4 In review in the seed matches SYN 12.1 step 7 and SYN 9.4, as pass 2 found.

## For the approver

The F1 and F2 decisions came from the coordinator agent. Treat them as proposals until you confirm them.

| Item | Default | Reviewer note |
|---|---|---|
| Q1 to Q4 (F1) | Owner names the approver; drafts private; approver only decides; issue is Open or Closed | No concern |
| F1 discard | An S&E Lead may discard any open Draft without reading it | A new right to remove other people's work; confirm it |
| Q6 (F2) | The owner returns a version whose approver is no longer eligible | A new right; no text is lost. Confirm it |
| F2 restriction | No change to a position, including its classification, by someone who cannot see its open version | Limits what a Data Steward and S&E Lead can correct; confirm it |
| Q5 (rest), A-09 | A user who may update retires; final | No concern |
| Q7 | No route to a hidden never-approved Draft | No concern |
| Q8 | Nobody else may act when neither approver nor owner can | Read the first "Worth fixing" item before confirming |
| OI-F022-01 | A Relationship Owner creates no positions | Narrows an FS 2.2 create right; confirm it |
| A-06 | Quick speed checks only | The record for WVR-PERF-01 is still pending |
