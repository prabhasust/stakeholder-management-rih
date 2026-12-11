# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed: `spec.md` (SHA-256 `a152ad182385…`), `clarifications-pending.md` (`9024076a3208…`), `checklists/requirements.md` (`e20098edd72b…`), `review/impact.md` (`79fefa97074e…`), `review/spec-feedback-2.md` (`aa011615131b…`) and the G2 pack (revision 3). The hashes the pack records match the files (**Observed**). Review prompt: `governance/prompts/reviews/E01-spec-review.prompt.md`. I relied on the G0 and G1 approval records: `check_gate.py --gate G0 --gate G1 --baseline` passed in this session (**Observed**; the WVR-001 note was shown). `git status` shows only the two untracked feature folders, so the run changed no human-owned file (**Observed**).

This is a later pass. The pass-2 review found 0 blocking and 0 worth-fixing items, so no earlier finding was left to re-check. This pass checks what revision 3 changed. Under the later-pass rule, a new finding is raised only if it is blocking.

## Earlier findings

| Pass | Findings | Status |
|---|---|---|
| Pass 1 | B1, B2, W1–W8 | All fixed (confirmed in pass 2). In this pass I spot-checked FR-005, FR-008, FR-009, FR-018, FR-025, Story 2 scenarios 3 and 6, SC-003, SC-006 and OI-01 to OI-06. They still read as pass 2 recorded them (**Observed**). |
| Pass 2 | None | — |

## What revision 3 changed, and whether it broke anything

Feedback 2 has the same text as feedback 1. The only body difference I could see between the two files is the title, and their byte sizes are identical (**Observed**). The pack (§6) and `review/impact.md` say that no requirement, scenario, success criterion, decision or open item changed. Here is what I checked:

- **New coverage rows for manifest decisions 1, 3 and 5** (`spec.md` scope coverage table, last rows). I compared each row with `BASELINE-MANIFEST.md` lines 26–30 (**Observed**):
  - Decision 1 (auto mode for AI output is not built) is correctly marked not applicable: F-040 adds no AI output.
  - Decision 3 (integration console, BI-21) is correctly marked "Used, not covered" and carried by F-047. This matches "Why this feature exists" and A-05.
  - Decision 5 (name screening against a test list) is correctly marked not applicable. FR-008 means a message carries no name, and the seed reuses the pack's cast, which F-048 screens.
  - None of the three rows adds scope or contradicts the manifest.
- **The labels line, Sources table, `clarifications-pending.md` (line 3), the checklist (validation run 4) and `impact.md`** now mention feedback 2. They all agree that it changes no decision (**Observed**).
- **Pack §3** now lists decisions 2, 4 and 6 as covered, decision 3 as used and not covered, and decisions 1 and 5 as out of scope. This matches the spec's table.
- `spec.md` still holds 0 `[NEEDS CLARIFICATION]` markers and 0 "assumed - pending review" lines (**Observed**).

## Blocking

None.

## Worth fixing

None raised. Revision 3 changed only bookkeeping text, and that text is correct.

## Assumed defaults for the approver

No "assumed - pending review" line remains. These items wait on a person, and none blocks G2:

| Item | Status | Reviewer view |
|---|---|---|
| OI-04 (Q1) | Parked; compliance owner; G3. Fail closed: nothing is sent. | Sound. It strengthens a control. |
| OI-05 (Q3) | Parked; compliance owner; G3. Seed-only rule meanwhile: Network records at General or Sensitive. | Sound for now. Get it answered before G3 so that no seed is built on the interim rule. Answer (c) would conflict with the interim rule. |
| OI-06 | Tech lead; G3. Test-only time-out, retry cap and breaker period meanwhile. | Sound. The spec invents no number. |
| A-03, P-01, P-02 | Due at G2; product owner or tech lead. You confirm them by approving. | No conflict with an approved source. |
| A-06 | FS-NOT-06 excluded (most restrictive reading). | Sound. It narrows scope. |

## Checked and found sound

- No pass-1 finding has come back. Pass 2 recorded all 10 as fixed, and the cited text has not changed.
- The manifest decisions are applied as the manifest records them. That covers decision 2 (simulated only, no live), decision 4 (WVR-002 for build-time content) and decision 6 (no sandbox region recorded, so the connector fails closed).
- The pack hashes match the files, and the pack's "Changes since last pack" section is accurate.
- No injection-like text was found in the files I reviewed.
