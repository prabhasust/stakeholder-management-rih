# Independent review: spec gate

Pass: 2
Blocking findings: 0

Checked `spec.md` (sha256 `de765e2b…`), `clarifications-pending.md` (`80bdf9a8…`), `checklists/requirements.md` (`2c8f69c3…`) and the G2 pack. These match the hashes in the pack (Observed). `check_gate.py --gate G1` passed (Observed); I relied on the G0 and G1 records and did not run the G2 check. I read `review/spec-feedback-1.md` and `review/impact.md`.

## Earlier findings (pass 1)
| Finding | State |
|---|---|
| Blocking: Q1 open (P8, BRU-06, NFR-AI-04 vs FS-AIC-01) | Fixed. Recorded as decided (option A, product owner, 10 Dec 2026, `spec-feedback-1.md`). The marker is gone from FR-001, and `grep` finds 0 `NEEDS CLARIFICATION` markers. Scope coverage and the Assumptions table say "decided". The constitution is untouched. |
| Worth fixing: Q2 / FR-004 | Fixed. Option C is recorded. FR-004, Story 1 sc. 3, the coverage rows (FS-AIC-01 and FS-CAP-07 Partial) and the data table agree with each other. FR-037 items 4 and 9 keep notes out of what is sent. |
| Worth fixing: 20-each split cited to SYN | Fixed. FR-037 item 3 labels it a Proposal and says the baseline gives only 80. |
| Worth fixing: non-stakeholder measure | Fixed. Story 8 sc. 4 says F-018 decides whether an item is raised and this feature scores only that no people are proposed. This matches FR-039 and the edge case. |
| Worth fixing: Q4 overrides F-019 FR-019 | Fixed. It is named in Q4, Story 5 sc. 1 and `clarifications-pending.md`, and listed for the plan in `review/impact.md`. |
| Worth fixing: Local pack 5% target | Fixed. Story 8 sc. 6 marks it [Proposed]. |

The fixes broke nothing I can find. Counts still match the pack: 9 stories, 39 FRs, 4 NFRs, 9 SCs, and `assumed=3 open=0 decided=2`.

## Blocking
None.

## Worth fixing
- `spec.md` Story 7 sc. 4 (line 185): "(unless Q2 approves the note text)" is stale. Q2 is decided as option C, so no note text is ever sent in this build. Fix: delete the parenthesis, or say "no note text is sent (Q2, option C)".
- `clarifications-pending.md` Q2 Option C says "a baseline change request is raised". The decision text (and FR-004) says the catalogue and F-019 are not changed. Fix: add one line saying whether the FS-AIC-01 baseline change request is wanted or not. This does not change what gets built.

## Checked and found sound
- The two decisions are applied as the product owner stated them, and nothing extra was added. Q3 to Q5 are unchanged.
- Every assumed default (Q3, Q4, Q5) is restrictive and reversible. None contradicts an approved source or weakens a control. The pack lists all three in one table.
- Manifest decisions 1, 4 and 5 are applied (FR-012, FR-038). The 14 case groups in FR-037 carry baseline counts that match SYN v1.3 as checked in pass 1 (sentiment shares, 3 meetings and 2 emails, 15 traps, 80 hard cases).
- No technology choices appear in the requirements. SYS and CON IDs, data classes, actors and the governance flags are filled in, and each "yes" names its assessment. Nothing goes outside the organisation (FR-030). CRM, media tools and portals stay out. The out-of-scope rows name a carrying feature.
- Open items OI-01 to OI-07 (CON-11 operation, spend cap, processing location, privacy review, approvals) stay with people, and FR-031 keeps the feature simulated-only until they are resolved.

## Assumed defaults for the approver
| Item | Default | Contradicts a source? |
|---|---|---|
| Q3 | Ask once, when the user first opens the item | No |
| Q4 | Sentiment Off; Suggest only in simulation or with a recorded sign-off (overrides F-019 FR-019 for sentiment only) | No |
| Q5 | Dismissed rows kept as Rejected, with the value and source text removed | No |

Verdict: Ready for human decision.
