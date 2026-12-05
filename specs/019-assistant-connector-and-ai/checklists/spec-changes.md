# Changes to `spec.md` after G2 approval

The G2 approval (2026-12-05, `af7864da241b`) asks the plan stage to apply its note first (rows 1 to 4). Plan feedback 1 (`review/plan-feedback-1.md`, 2026-12-05, **Decision PF1**) decides the blocking finding of the plan review on the fail-closed side and asks for the spec changes in rows 5 to 10. Each change is listed so the approver can see it at G3 (re-approval of `spec.md`). No requirement was removed. Rows 5 to 10 make the alert rule **stricter** for deleted sources (they now raise the AI permission test failure alert); nothing is loosened. Plan feedback 2 (`review/plan-feedback-2.md`, 2026-12-05, **Decision PF2**) asks for rows 11 to 13: one more sandbox condition (stricter) and one new open item; no requirement, scenario or success criterion changes.

| # | Where | Change | Why |
|---|---|---|---|
| 1 | Header "Status" | "Draft, for review at G2" → approved at G2, changed at plan to apply the G2 note and plan feedback 1, re-approved at G3 | Accurate status |
| 2 | FR-028 | Added: a canary inside a hidden field stays out of the seed like every hidden value; the seed build also fails if such a canary's phrase appears in any seed text | G2 approval note; review pass 5 W1 |
| 3 | FR-029, canary bullet | Added: a hidden-field canary is covered by citing its record as a source; its phrase is never in the seed; expected result for all four users is a reply without it | G2 approval note; review pass 5 W1 |
| 4 | Sources used | `reviews/spec-review.md` row: pass 3 `3101849224d1` → pass 5 `eb6c0a138681`; added the G2 approval record `5461a6ab159f`; added plan feedback 1 and the plan review | G2 approval note; PF1 |
| 5 | FR-004 | "no longer exists or is archived" → only an archived record the user may still open is "withheld – unapproved source"; a source **not found** as the user (deleted or hidden) is "denied" with the AI permission test failure alert | **Decision PF1**; plan review blocking finding |
| 6 | Edge case "A source that was deleted or archived after the answer was formed" | Split: archived and still openable → "withheld – unapproved source", no alert; deleted → "denied" and the alert, because F-006 answers deleted and hidden the same way | **Decision PF1** |
| 7 | Story 2 scenario 6 | "deleted or archived" → "archived … that the user may still open"; added: a record or document not found as the user is treated as in scenario 4 ("denied", alert) | **Decision PF1** |
| 8 | SC-012 | A planted deleted record and a planted deleted document each give "denied" and 1 alert; the "withheld – unapproved source" list now names an archived record the user may still open instead of a deleted record | **Decision PF1** |
| 9 | Assumptions table, A-12 | Archived half kept as an assumption (SF3); deleted half replaced by **Decision PF1**; owner security lead, confirmed before G5 | **Decision PF1** |
| 10 | Labels line; Clarifications | Added the **Decision PF1** label; new session "2026-12-05 (plan feedback 1)"; the review-pass-2 bullet on deleted or archived sources is marked as changed by PF1 | **Decision PF1** |
| 11 | OI-02 | Added: a person also confirms that data movement across regions is off for the agent's environment; both are sandbox conditions, recorded with who set them and against which entry | **Decision PF2** item 12 (E09-01, MS-27) |
| 12 | Assumptions table (new row OI-11) | New open item, a roadmap line for F-028: plain-text rendering, hidden fields out of knowledge sources, web search off, the `srih.writeRefused` topic, no other tool or action, versioned prompts | **Decision PF2** item 14 (E09-03) |
| 13 | Status line; Labels line; Clarifications; Sources used | Added the **Decision PF2** label, a session "2026-12-05 (plan feedback 2)" and the plan-feedback-2 source row | **Decision PF2** |

After this gate no task edits `spec.md`: any spec wording change found at tasks or implement goes to `implementation-notes.md` for re-approval at G5 (plan feedback 1, tasks-stage decision).
