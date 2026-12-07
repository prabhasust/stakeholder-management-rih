# Privacy and automated-decision assessment (D12): F-051

**Needs input** (compliance owner decides). The plan's defaults are interim: **REG-004 is not engaged by F-051**, and the compliance owner confirms at G5 (plan feedback 1, section 7). Drafted because the spec's governance flag says Home shows counts and cards from existing records.

| Question | Answer | Source |
|---|---|---|
| Does F-051 collect new personal information? | No. No table or field is added. Home shows counts by organisation type (no person) and what existing doors return for the user | Spec "Key Entities"; A-04; ADR-F051-03 |
| Does it score, rank or profile a person? | No. Nothing is scored, ranked or graded. The charts count organisations and records by type; the risk grid counts risks; no score of a person (FR-027) | FR-027, FR-041 |
| Does it show opinion about a named person? | No. The feed family and sentiment moved out | `review/moved-out.md` |
| Does any AI make or suggest a decision about a person? | No AI runs | Spec governance flags |
| Is anything sent outside the hub? | No | Spec governance flags |
| Can a count reveal a hidden record? | No: counts cover only records the user may open; a user who may open none sees 0 | FR-041; T-51-05 |
| New browser storage? | `srih.navGroups`: group keys only, session only, cleared at sign-out | data-model §2.5 |
| Test data | Synthetic cast only; new text under WVR-002, screened | FR-029 |

**Profiling (REG-004, To confirm)**: F-051 adds no profiling. **Default in the plan: not engaged.** The compliance owner records it at G5, and it is re-checked with F-025 (the sentiment form) and F-035 (the feed), which now carry the moved-out family.

**Automated decision**: none.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | revised after plan feedback 1 | recorded in the G3 pack |
| `governance/baseline/nfr-spec.md` | v1.5 (NFR-PRV-04, NFR-AI-06) | `aa7beebf95af` |
