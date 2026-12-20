# Independent review: spec gate

Blocking findings: 0

Pass: 3. I reviewed `spec.md` revision 3 (SHA-256 `a241ec10b892…`) and `clarifications-pending.md` revision 3 (`412fe7bc0209…`). Both hashes match the G2 pack (**Observed**, `shasum -a 256`). I checked them against E01 (`governance/prompts/reviews/E01-spec-review.prompt.md` v2.7.0), review pass 2 and spec feedback 2 (`review/spec-feedback-2.md`). Earlier gates: `check_gate.py --baseline` and `--gate G1` both reported **GATE CHECK PASSED** (**Observed**), and I relied on those records. `git status` shows that only the feature folder and its pack are new. No human-owned file was changed.

## Earlier findings (pass 2)

| # | Pass-2 finding | Status |
|---|---|---|
| W1 | The B4 consultation open from T−8 months does not fit SIM §8 step 14 or SIM §7.2 ("A consultation opens") | **Addressed.** The T−8 months to T+21 days dates are kept, as feedback item 5 says. The showcase moment is now given to the `policy.publish` sample scenario, which opens a consultation during the run (US4-16, FR-021 `src:`, coverage row "SIM §8 steps 13 and 14"). The wording matches SIM line 654 (`policy.publish`: "A consultation opens with a closing date") and line 708 (**Observed**). The realism point (a consultation open for about 8½ months) is left for the product owner to settle by approving. See the first worth-fixing point for how this choice is recorded |
| W2 | The spec did not say whether the consultation in the policy-items feed is the same item as in the consultations feed | **Fixed.** Assumption A-07 says it is one pack item, with one identifier, counted once, with one answer-key record that names both reads. The same rule is applied in US2-3, FR-024, the Clarifications, the assumptions table and `clarifications-pending.md` Q4. The fix breaks one thing (second worth-fixing point) |

## Blocking

None.

## Worth fixing

- **spec.md Clarifications, session "spec gate, feedback 2" (line 39: "It also answers the two 'worth fixing' points of review pass 2"; line 41: "**Decision** re-confirmed (spec feedback 2 item 5)"); assumptions table row "B4 dates"; `clarifications-pending.md` line 41 ("re-confirms the B4 dates after review pass 2 questioned them"); G2 pack §4 ("it settles both points").** Spec feedback 2 is the same as feedback 1, byte for byte, except for its title (**Observed**: `diff` shows only line 1). It was written without reference to review pass 2 and says nothing about pass 2's question. It is therefore not evidence that a person looked at the pass-2 reading and chose T−8 months again. Keeping feedback item 5 as written is a reasonable default. But labelling it a re-confirmed **Decision** that "answers" the pass-2 point claims a human decision that the record does not show. Fix: say that the dates follow feedback item 5 as written, and that feedback 2 repeats feedback 1 and does not address pass 2. List the B4 dates (and the "policy.publish sample plays step 14" reading) as a point for the approver to confirm at G2.
- **spec.md FR-024, policy bullet ("every policy item is of the new policy-item kind taken from SIM 5.4 (not a SYN content type)"), set against A-07 and US2-3.** Under A-07 the B4 consultation, a content type 12 item, is returned by the policy-items read under its own identifier. So the policy-items feed holds at least one item that is not of the new policy-item kind, and FR-024's "every policy item" sentence no longer holds as written. The same gap leaves open whether the B4 consultation, dated at T−8 months, counts toward the minimum "one policy item published before T−42 days". These two points change the seed-count test and the kind check that US4-5 and US4-12 ask for. Fix: write "every policy item seeded as a policy item is of the new kind; the B4 consultation also appears in the policy-items read but stays a content type 12 item (A-07)". Also say whether it counts toward the before-T−42-days minimum. **Proposal**: it does not count, so that at least one true policy item exists on each side of the split.

## Checked and found sound

- No `[NEEDS CLARIFICATION]` marker and no "assumed - pending review" line is left. `clarifications-pending.md` reads `assumed=0 decided=5 open=0`.
- A-07 is labelled as an Assumption. It has owners (product owner, test lead) and a due point (G3). It cites the feedback's "most restrictive option" rule. Choosing one item over two copies is the more restrictive option, because no second record exists that could disagree with the first.
- US4-16 and FR-021 cite SIM §7.2 and §8 step 14 correctly. The "a submission is tracked" half of step 14 stays with OI-01.
- `clarifications-pending.md` Q2 option A is now marked "(rejected)" and the Decision stays B (Network only). This matches FR-025 and the Actors table.
- Q1, Q3, Q4 and Q5, OI-01 to OI-05, FR-001 to FR-027, NFR-001 to NFR-004, the governance flags, the data table, the integration touchpoints and the coverage table have not changed since pass 2, apart from the edits listed in pack §6. Pass 2's "checked and found sound" items still hold. E01 checks 1 to 9 still pass, including read-only and "nothing sent on its own" (check 9).
- The Sources-used table lists feedback 2 and review pass 2 with hashes. The pack's file hashes match the files.

### Decisions and proposals for the approver

There are no assumed defaults. Approving confirms these items:

| Item | What the spec says | Reviewer view |
|---|---|---|
| Q1 to Q5 | Decided in spec feedback 1 (repeated in feedback 2) | Sound; OI-02 and OI-04 remain for their owners |
| B4 dates | Open T−8 months to T+21 days; showcase step 14 played by the `policy.publish` sample | Please confirm explicitly. Feedback 2 did not address pass 2 (first worth-fixing point) |
| A-07 | One item, one identifier in both feeds | Sound; tidy FR-024 (second worth-fixing point) |
| P-06 / P-07 | Paper as PDF reference; statuses received, under review, closed | Proposals for the product owner at G3 |
