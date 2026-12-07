# Spec changes after G2: F-037

**None.** The plan stage, including the changes for plan feedback 1, did not change `spec.md`. **Observed** on 2026-12-08: SHA-256 `a241ec10b8927d2121f1ee6fa0746a5fa78a9915048e698b2d26edcc24956bca`, the hash in `governance/approvals/037-public-feeds-and-consultation/G2.yaml`.

Points the plan settles without changing the spec (each is a Proposal in `plan.md`, confirmed by approving G3):

| Spec text | How the plan reads it | Decision |
|---|---|---|
| US4-14 "the minor increase of the version on the base branch when the plan starts; **Observed** 2.5.0 in this checkout" | The base is now 2.10.0, so the pack becomes 2.11.0 (or the base minor + 1 at T002) | DEC-F037-10 |
| FR-001 change kinds "acting arrangement start or end" | Two kinds: `acting_start`, `acting_end` | DEC-F037-04 |
| FR-024 "a current directory entry for every government person" | Each person's latest change; every person has a `new_arrival` | DEC-F037-04 |
| FR-024 B4 "opens at T−8 months" | Offset −243 days | DEC-F037-06 |
| FR-011 "not allowed" | `forbidden` (the source refused) and `not_allowed` (the hub's own rule: unapproved source, disabled connector) | DEC-F037-09 |
