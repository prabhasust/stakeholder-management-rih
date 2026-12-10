# Changes to spec.md (and clarifications-pending.md) after G2 approval

**Ready for review (G3).** `spec.md` was approved at G2 at sha256 `de765e2b253d…` (`governance/approvals/020-ai-capture-inbound/G2.yaml`). Every change made since is listed here, for re-approval with the plan at G3. No requirement, success criterion or acceptance scenario changes what is built except row 3, which narrows an edge case labelled **Proposal**.

| # | File and place | Before | After | Why |
|---|---|---|---|---|
| 1 | `spec.md` Story 7 scenario 4 | "(unless Q2 approves the note text)" | "(no note text is sent: Q2, option C)" | G2 note "Carried to the plan" (spec review pass 2, Worth fixing 1): Q2 is decided, so the words were stale |
| 2 | `clarifications-pending.md` Q2 Decision paragraph and option C row | Option C said "a baseline change request is raised" | None is raised by F-020; raising one for FS-AIC-01's pasted note source is the product owner's choice, later | G2 note (spec review pass 2, Worth fixing 2) |
| 3 | `spec.md` Edge cases, "A proposed summary longer than the interaction summary's limit" | Shown in full, marked, must be edited to fit before acceptance | Dropped like a value that fails a check (FR-005); the user writes the summary | DEC-F020-14: the AI Suggestion log row (`suggestedValue` ≤ 4,000, **Observed**) and the interaction `summary` (≤ 4,000) cannot hold a longer value for review; F-018 plan feedback forbids widening columns. Product owner confirms at G3 |
| 4 | `spec.md` Status line | "Draft, for review at G2" | "Approved at G2 (10 Dec 2026); changed at plan for the items in `checklists/spec-changes.md`, for re-approval at G3" | Accuracy |
