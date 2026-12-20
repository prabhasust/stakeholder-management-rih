# Spec changes after G2 — F-021 Commitments and obligations

Every change made to `spec.md` after its G2 approval (G2 record, 9 Dec 2026, spec hash `9c3694f2d906`). SCH-01 to
SCH-04, SCH-06 and SCH-07 apply the five G2 conditions (the approval asks the plan stage to apply them). SCH-05
corrects a count the spec left "to be counted at plan stage". Approving G3 re-approves the spec as changed
(DEC-F021-12).

| ID | G2 condition | Where in `spec.md` | Before | After | Evidence |
|---|---|---|---|---|---|
| SCH-01 | 4 (Q1 to Q5 confirmed; Cancelled on no column; P-05) | Status line; Clarifications intro; 38 inline markers; "Assumptions and proposals" row Q1 to Q5 | "Draft, for review at G2 … `(assumed - pending review)`; nobody has decided them yet"; each marker "(assumed - pending review)" | "Approved at G2 … with five conditions"; each marker "(confirmed at G2)"; row "Defaults confirmed at G2 (condition 4)" | `G2.yaml` notes, condition 4 |
| SCH-02 | 2 | Story 8 Independent Test; Story 8 scenario 1 | "every case of FR-031"; "listed in FR-031 … counts FR-031 states" | "FR-032" in each place | `G2.yaml` condition 2; spec review "Worth fixing" 1 |
| SCH-03 | 1 (reminder content) | FR-015; Story 4 new scenario 11; SC-003; "Data and classification" row Reminder | FR-015 allowed title and due date for every reminder; recipients class general-personal | Above general (Sensitive, Ministerial – restricted): reference and link only, no kind, days, title or due date (narrowed by the security lead, plan gate feedback 1; also changes Story 4 sc. 11, FR-032 item 10a and P-03); recipients as hub user references only, class general; SC-003 counts both; FR-015 also names the link | `G2.yaml` condition 1 |
| SCH-04 | 1 (pack cases) | FR-032 new item 10a; item 11 "62" → "64"; P-06 | 62 named cases | + `COM-REM-SENSITIVE`, `COM-REM-RESTRICTED`; 64 named cases | `G2.yaml` condition 1 ("add a scenario and pack cases") |
| SCH-05 | — (plan-stage count) | A-01 | "48 commitment rows with 34 distinct identifiers … the exact split is counted at plan stage" | "34 commitment rows with 34 distinct identifiers" and the split by source and status; no link row points at a commitment | **Observed**: `jq` over `data/synthetic/seeds/sys-006.json` (pack 2.14.0): 34 rows with `@srih.entitySet = srih_commitments`, 34 distinct `srih_commitmentid`; statuses done 12, open 14, in-progress 5, overdue 3 |
| SCH-06 | 3 | FR-032 item 12 | no count | "20 cases: 17 refusal inputs and 3 schedule configurations … adding no new commitment" | Counted from the item's own list: owner ×3, consulted/informed ×2, required fields ×5, title 201, not a date, made-by, "Overdue", Done without note, Cancelled without reason, board move = 17; schedules default, changed, unreadable = 3 |
| SCH-07 | 5 | Dependencies, first line under the table | — | "F-032 takes over sending commitment reminders and will depend on F-021; the roadmap owner updates `features.yml`" | `G2.yaml` condition 5 |

No requirement was removed. SCH-03 and SCH-04 narrow what a reminder may carry and add two test cases, as the approver
asked. SCH-05 changes no requirement, because the 34 existing commitments stay as they are, apart from the stored
status word of FR-032 item 11. The spec's "Sources used" hashes are those of the specify stage. The plan's "Sources
used" table holds the current ones.
