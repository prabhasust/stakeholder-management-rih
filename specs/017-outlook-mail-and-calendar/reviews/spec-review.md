# Independent review: spec gate

Pass: 4

Blocking findings: 0

Reviewed: `specs/017-outlook-mail-and-calendar/spec.md` (SHA-256 `fe2a8e593cfb…`), `clarifications-pending.md` (`41d41c11f6a3…`), `checklists/requirements.md` (`c5c8cc7d128a…`), `review/spec-feedback-3.md` (`958050ad0644…`) and `governance/packs/017-outlook-mail-and-calendar/G2-pack.md`. I checked them against my pass-3 review, E01 and the rules in `prompts/independent-review.md` for later passes.

**Observed** in this session:
- `check_gate.py --gate G0 --gate G1` passed, and so did `check_gate.py --baseline` (waiver WVR-001 noted). I relied on those approval records.
- All three file hashes in pack section 1 (lines 13–15) match the files as they are now.
- `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 "assumed - pending review" lines. By count it has 7 user stories, 69 Given scenarios, 39 FRs, 4 NFRs and 13 SCs, which matches pack lines 22 and 70. `checklists/requirements.md` has no unticked item.
- Since the run's start commit (`335fc20`), the only human-owned path the run changed is its own G2 pack.

I did not run the G2 gate check, because G2 is the gate under review.

## Earlier findings (pass 3)

| # | Pass-3 finding | Status |
|---|---|---|
| W1 | The pack's `spec.md` hash was stale | **Fixed.** Pack line 13 is `fe2a8e593cfb…`, which matches the file. The `clarifications-pending.md` hash (line 15) also matches. The counts still match. |
| W2 | `spec-feedback-3.md` missing from the Sources tables and from pack line 5 | **Fixed.** It is in spec.md line 600 and in clarifications-pending.md line 168, with the correct hash `958050ad0644`. Pack line 5 says that the pack follows feedback 3. |
| W3 | Option B "Effect" in clarifications-pending.md still left IT-06 to F-018 | **Fixed.** Line 74 now says "IT-06 and the restricted part of the Correspondence row cannot be met through mail (OI-09)". |

The fixes broke nothing that changes what gets built. No FR, scenario, decision, scope, class or open item changed. The spec gained the "Session 2026-12-05 (spec feedback 3)" block (lines 39–45) and one Sources row. Both are consistent with feedback 3, which asked for "Change nothing else". Two small text problems came with the fixes; they are listed below.

## Blocking

None.

## Worth fixing

1. **`spec.md` lines 39–47, Clarifications.** The new "Session 2026-12-05 (spec feedback 3)" block was inserted directly above the Q1–Q8 decision bullets (line 47 onward), with no heading between them. A reader now sees Q1–Q8 filed under the feedback 3 session, but they were decided in feedback 1 (2026-12-04). The text of each bullet is correct, so nothing built changes. Fix: put a heading such as "### Decisions (spec feedback 1, 2026-12-04)" before line 47, or move the session blocks below the Q bullets.
2. **G2 pack line 71.** It still says "**Not run**: an independent E-review of this revision (pass 3)". Pass 3 did run (0 blocking, 3 worth fixing), and this file is pass 4. Fix: say that pass 3 found 0 blocking and 3 worth fixing, all fixed, and point to this pass-4 review.

Note, not a finding against the author: line 3 of `review/spec-feedback-3.md` calls itself "Spec feedback 2". This is a human-provided decision file, so the author correctly did not change it. The file name, the heading "#3" and its content make clear that it is feedback 3.

## Decisions applied (for the approver to confirm)

No "(assumed - pending review)" defaults are left. Approving G2 confirms these decisions. The coordinator agent wrote them under the delegation of 4–5 December 2026, which is not recorded in `governance/approvals/` or `governance/decisions/` (the spec says this at line 11 and the pack at line 7).

| Q | Decision | Reviewer note |
|---|---|---|
| Q1 | Read one chosen message by reference, with attachments; no list, search or notifications | Sound; least access |
| Q2 | No calendar read without the signed-in user's token; the conflict is raised as OI-08 | Sound; takes neither side |
| Q3 | Mail nothing above `sensitive`, calendar nothing above `general-personal`; kept by feedback 3 | Sound for this build. **Approving it accepts OI-09**: IT-06, the restricted part of SIM §5.5 "Correspondence" and F-043 Story 3 scenario 3 are not met through mail until the catalogue owner and the product owner choose (a) or (b), before F-018's spec gate |
| Q4 | No send in F-017; F-032 (OI-05) | Sound |
| Q5 | Skip private, confidential and personal events; count only | Sound; more restrictive than FS-CAP-05 |
| Q6 | File attachments and inline images with content; others marked "not read" | Sound |
| Q7 | Minimum counts per kind; exactly half opted in (A-07 for an odd number) | Sound |
| Q8 | Own limiter with a test-only limit; mock limit is a setting with a Proposal value; headroom at F-036 | Sound |
| FB-2 | Stateless connector; state held by F-018 through F-012 | Sound; meets CF-04 |
| P-06 | Failed removal at opt-out: error to the caller, later "opted out" notifications refused | Proposal for the security lead at G3 |

## Checked and found sound

- **Feedback 3 applied in full and nothing more.** Each of items 1–4 is applied: the split Correspondence row (spec lines 389–391), OI-09 replacing A-05 (lines 341, 535 and 556), the F-043 effect in `impact.md`, and the same text in Q3's "Why it matters" (clarifications lines 62–69) and the pack (lines 7, 25, 81 and 104).
- **Q3's effect agrees across the files:** spec (Q3, FR-020, FR-039, edge case line 234, coverage rows SYS-002, IT-06, Correspondence; OI-02, OI-09), `clarifications-pending.md` (Q3 option table and decision), and the pack (sections 2, 3 and 5).
- **The pack's hashes, counts and trace table** match the files as they are now.
- **Unchanged since pass 3 and still sound:** OI-08, data classes, scope (read only; no list, search, send, write or delete; no application permission, service identity or offline token; nothing set to live), the rest of the coverage table, labelling, terms and governance flags (E01 checks 1–9).
- INJECTION-SUSPECT: none found in the inputs read.
