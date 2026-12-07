# Spec changes after G2 — F-023 Risk and escalation register

Every change made to `spec.md` after its G2 approval (G2 record hash of the spec: `fccc837d652e`). Approving G3
re-approves the spec as changed (DEC-F023-08).

| ID | Stage | Where in `spec.md` | Before | After | Why | Evidence |
|---|---|---|---|---|---|---|
| SCH-01 | plan | FR-026 item 4; FR-026 closing sentence; A-01; assumption table row A-01 | "The 36 existing placeholder risks … the records seed holds 77 risks"; "The 36 placeholder risks …"; "holds 36 risk rows"; "36 placeholder risks" | "The 18 existing placeholder risks (36 seed rows, two per risk) … the records seed holds 59 risks"; "The 18 placeholder risks …"; "holds 36 risk rows for 18 distinct risks (two rows per risk)"; "18 placeholder risks (36 rows)" | The spec counted seed rows as risks. Each placeholder risk appears twice in `data/synthetic/seeds/sys-006.json` | **Observed** at plan stage: 18 distinct `srih_riskid` values, each in exactly 2 rows (`sys-006.json`, hash `e2915cf1ab93`) |

No requirement, acceptance scenario or success criterion changed meaning: the new-risk counts (25 + 16 = 41, 3
escalated) are unchanged. `research.md` R-02 and R-14 were corrected to the same count.
