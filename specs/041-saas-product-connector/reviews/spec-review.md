# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed: `specs/041-saas-product-connector/spec.md` revision 3 (SHA-256 `f7b43612dfbd…`), `clarifications-pending.md` (`6d9bd6931543…`), `review/impact.md` and `governance/packs/041-saas-product-connector/G2-pack.md` revision 3. I checked them against `review/spec-feedback-2.md` (`d1a751715982…`, the same text as feedback 1) and pass 2 of this review. Review prompt: `governance/prompts/reviews/E01-spec-review.prompt.md`. Earlier gates: in this session `check_gate.py --gate G0 --gate G1` and `--baseline` both printed "GATE CHECK PASSED" (**Observed**), and I relied on those approval records. The four hashes in pack §1 match the files (**Observed**: spec, clarifications). `git status` shows only the new spec folder and pack folder as changed, so the run changed no human-owned file (**Observed**).

## Earlier findings

Pass 2 had 0 blocking and 2 worth-fixing findings. Neither is fixed. Both files carry the same text as at pass 2 (**Observed**, grep). The cause looks clear. The spec's Sources table (line 497) and pack §4 and Sources (line 120) still cite this review as "Pass 1, `60d2d52e6c23`". This file was pass 2 (`a955bc644e6c…`) before this pass replaced it. So revision 3 was written without reading pass 2.

| # | Pass 2 finding | Status |
|---|---|---|
| W1 | The mock's refusal of restricted items could hide a leak in the connector's filter (Story 1 scenarios 4 and 5, Story 4 scenario 3, FR-019, SC-002) | **Not fixed.** See Worth fixing 1. |
| W2 | A-06 says "the reviewer decides" | **Not fixed.** See Worth fixing 2. |

## Blocking
None.

## Worth fixing
1. **spec.md Story 1 scenarios 4 and 5 (lines 47–48), Story 4 scenario 3 (line 111), FR-019 (line 228) and SC-002 (line 261). Carried from pass 2, not fixed.** The mock refuses any item at the restricted sensitivity (Default Q8). The spec does not say whether it records the fields of a call it refuses. If an implementation refuses first and records nothing, the IT-48 plant test ("none of the plants arrives at the mock") would pass even with the connector's filter missing, because the mock's refusal would hide the leak. SIM-MCK-10 ("record every field it receives") supports the right reading, so this is not blocking. Fix: in FR-019 and Story 4 scenario 3, state that the mock records every field of every call it receives, including calls it refuses. In Story 1 scenarios 4 and 5 and SC-002, state that "reaches/arrives at the mock" means "appears in the mock's received-fields record".
2. **spec.md A-06 (line 280) and the Assumptions table row A-06 (line 446). G2-pack §5 (line 53). Carried from pass 2, not fixed.** The text says "Reviewer note: … the reviewer decides". A reviewer decides nothing; the approver does (A1 rule 1). Fix: change it to "the approver confirms this, or chooses to mark the send parts of IT-79 and IT-80 Partial". `review/impact.md` line 22 ("Pending the reviewer's choice") needs the same change.
3. **spec.md Sources table (line 497); G2-pack §4 (line 39) and Sources (line 120).** These lines name only review pass 1 and a hash this file no longer has. Fix: cite the review pass the revision answers, with its current hash. Pack §4 should report the latest pass's counts. This is a records fix only, and it follows from W1 and W2 above, so it is not a new finding.

## Checked and found sound
- **Revision 3 changes (author self-check)**: I checked each new citation against its source text (**Observed**). CF-11 matches FR-017 and Story 6 scenario 11 (one span, target, operation, outcome, duration, retry count, no payloads). CF-21 matches FR-024. CF-06 is correctly out of scope, because SYS-017 `acts_as: service`. CF-19 is about Microsoft mocks and CF-22 about sandbox parity, so both are correctly out of scope. DC-03 (`x-data-class`) matches FR-016. DC-05 matches FR-009. IA-10 does apply NFR-AVL-10's keep-working rule to every connector's breaker. NFR-AVL-10's own text is about AI, so marking it Partial "as applied through IA-10" is honest. SAAS-06 and SAAS-10 are worded as the spec says. IA-19 matches FR-015. SIM-PRN-07 and SIM-DAT-04 match Story 4 scenario 17. SIM-PRN-12 and SIM-PRN-13 match FR-020 and Story 4 scenarios 1 and 15.
- None of the revision 3 changes undoes a pass 1 or pass 2 fix. Q1 option C, "a named user acting", Q8 and `superseded` are all intact. So are the re-check at delivery, the health-check reporting, the sandbox refusal, the named assessments in the governance flags, and the exact SIM-MCK ids.
- `spec.md` has no `[NEEDS CLARIFICATION]` marker, no "pending review" text and no "named hub caller" (**Observed**, grep). The "(assumed - pending review)" label for Q8 appears only in `clarifications-pending.md` and the pack, as feedback point 3 requires.
- The coverage table and pack §3 agree on Covered, Partial and Out of scope. NFR-AVL-10, SAAS-10, SYN-CHK-18 and SYN §14 gate 11 are Partial in both.
- E01 checks still hold. The spec makes no technology choices. Scope and out-of-scope are clear. Every "Yes" governance flag names its assessment, and no flag decides whether an obligation applies. With option C nothing is sent, and nothing is ever sent without a request.

## For the approver
SF-1 (and SF-2, which repeats it word for word) was written by an agent acting for the product owner, not by a person. When you approve G2, you adopt Q1 option C and the Q2–Q7 defaults as your own decisions.

| Item | Default or assumption applied | Contradicts a source, weakens a control, or adds scope? |
|---|---|---|
| Q8 (assumed - pending review, security lead) | The SaaS mock applies the seed's scope and sensitivity rules to the hub's service identity. It accepts and returns only items in scopes the service may use, and refuses ring-fenced or restricted items. | No. It is closer to SIM-MCK-16 than the alternative. See Worth fixing 1 on recording refused fields. |
| A-06 (assumption, product owner and architect) | The IT-79 and IT-80 send tests use the test-only approved list that exists only in the test. | No. It is the same device SF-1 allowed for IT-48. The alternative is to mark those send parts Partial. You decide (see Worth fixing 2). |
| A-04, A-05 | An unknown record is recorded "not found". A delivery signed with a replaced secret is refused. | No. Both are the restrictive reading. |
