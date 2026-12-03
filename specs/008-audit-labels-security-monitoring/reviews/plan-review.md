# Independent review: plan gate

Pass: 4

Blocking findings: 1

**Spec changed since pass 3 (expected).** `spec.md` is now `a94371522242` (pass 3 read `104a8be1c81a`). The change is plan feedback 3, row 46 of `checklists/spec-changes.md`: `reason` is removed from the FR-010 detail keys, and a refused approval attempt carries `refusal=<code>` (US1-20). The person re-approves the spec at this gate (G2 approved `729baa642f0b`). I reviewed the plan against the spec as it now stands. I did not run `check_gate.py` for G3; I relied on the G2 record for G0 to G2. The G3 pack's hashes for `spec.md`, `plan.md`, `data-model.md`, `connector-specifications.md`, `mock-specifications.md`, `threat-model.md` and `test-strategy.md` match the files as I recomputed them with `shasum -a 256` in this pass.

## Blocking

- `data-model.md` line 118, `docs/architecture/architecture.md` line 276 and line 362: the `reason=` key is still used in event details. Both are refused by the rules this feature sets: `spec.md` FR-010, `data-model.md` §3 (line 116) and TS-EVT-03 say a detail carrying `reason=` is refused by the event builder and by the monitoring mock (400). But the same documents require these events. Line 118 gives a refused approval attempt as `action=approve_elevation;reason=<HubApprovalRefusal>`, which US1-20 and FR-003 require to reach the monitoring mock. Architecture line 362 says the same (`action=approve_elevation;reason=<code>`). Architecture line 276 gives the refused-at-submission step as `step=refused_at_submission;reason=tool_unavailable`, and FR-007 requires that step as an event. So the required events would be refused, and a builder that follows the architecture text would send a reason-named key the spec forbids. Fix: in `data-model.md` line 118 and `architecture.md` lines 276 and 362, change `reason=` to `refusal=`. In `data-model.md` §3 say how a submission refusal reaches the event (for example `step=refused_at_submission;refusal=<SubmissionRefusal>`), since the grammar does not say it today. Make architecture line 276 match. Add to TS-ATT-01 (or TS-EVT-03) a refused-at-submission event that the builder and mock accept with `refusal=`.

## Worth fixing

- `plan.md` D-REASON (line 337) is labelled "Decided — product owner", but `checklists/open-items.md` CHK036 says the `refusal` key is the author's proposal awaiting confirmation. Make the two agree. Recommendation: label it "Proposed, default applied (assumed - pending review)" and let the approver confirm it at G3.
- `review/impact.md` line 51 says F-009 and F-043 read the approval-refusal detail, so `refusal` replaces `reason` for them. It is left to "product owner, next replanning". Name that item in `change-requests.md` or `checklists/open-items.md` with an owner and a gate, so it is not lost.
- `mock-specifications.md` line 59 says "reset" but not whether a reset clears the cursors the mock has issued. TS-CUR-02 covers recovery after a 400, so this does not block. Say it in one clause: either the reset clears the issued cursors (the hub then gets a 400 and re-reads) or it does not.
- `threat-model.md` lines 24 and 25: T-PAM-07 sits above T-PAM-05. Still not fixed. Cosmetic.

## Earlier findings (pass 3)

- Blocking 1, `reason` in the FR-010 key list and `data-model.md` §3 key list: **fixed** in `spec.md` FR-010 (line 202), `data-model.md` §3 key list (line 116), `contracts/security-monitoring-mock.openapi.yaml` (the pattern at line 304 and the description at line 305), `mock-specifications.md` line 43, `threat-model.md` P-03, and `test-strategy.md` TS-EVT-03 (line 79). **But** the fix left `reason=` in three other places, listed under Blocking above. So this finding is **not fully fixed**.
- Worth fixing, 400 on a stored cursor: **fixed.** Decision D-CUR-400 is recorded in `plan.md` line 336; `data-model.md` §2 (line 51) states the hub clears the cursor and re-reads from the first page; `connector-specifications.md` §7 (line 207) overrides "held as bad_data" for both lists; `test-strategy.md` TS-CUR-02 (line 88) is the hub-side test; `checklists/open-items.md` CHK037 is closed by it. The assumption is no longer an assumed default.
- Worth fixing, reset of the mock's cursors: **not fixed** (see Worth fixing above).
- Worth fixing, T-PAM-06/07 order: **not fixed** (cosmetic).

## Assumed defaults for the approver

| Item | Default | Where | Status |
|---|---|---|---|
| Key name for a refused approval attempt's code | `refusal` (replaces `reason`) | `spec.md` FR-010, US1-20; `plan.md` D-REASON; CHK036 | Proposal, assumed - pending review. Not blocking: the alternative (drop the code) would break US1-20. Confirm at G3. |
| Hub behaviour on a 400 for a stored cursor | Clear the cursor and re-read from the first page | `data-model.md` §2; `connector-specifications.md` §7 | Decided (D-CUR-400). No longer an assumption. |
| Reason length | 500 characters after trimming | FR-002, P-03 | Decided (D-RSN). |

## Checked and found sound

- Reason text: no event key `reason` in the spec, `data-model.md` §3 key list, mock pattern or TS-EVT-03b (the exceptions are the three places under Blocking).
- Mock contract pattern at `contracts/security-monitoring-mock.openapi.yaml` line 304 matches the key list in `data-model.md` §3 line 116 exactly.
- Cursor rule: the stored cursor is updated only after every page is queued (`data-model.md` §2; TS-CUR-01); `since` is gone from the mock contract, ADR-004 and the specifications.
- Read model: a late tool approval is handled in both directions (TS-APPR-05), so the hub's clock decision (D-CLK) has a test.
- Record store: the audit tables are append-only; the outbox and the cursor table are working state with named columns only (ADR-001, data model §2, ADR-004 (4)).
- Integration: each touchpoint names SYS, CON, pattern and mock; no direct call that needs an NFR-INT-06 row.
- No AI behaviour in this feature; FR-037 and the mock token rules are in the threat model.
- Human-owned files: none is changed by this run beyond the feature folders and `docs/architecture/architecture.md`.
