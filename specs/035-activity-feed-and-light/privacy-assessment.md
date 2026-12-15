# Privacy and automated-decision assessment (D12) — F-035

**Ready for review.** Drafted by the agent; the compliance owner decides (GTE-PRV-01). **G2 note 1**: "Noted" marks,
follows and mentions record staff behaviour, so the governance row "records opinion or behaviour about a person" is
treated as **Yes** for staff behaviour (it stays No for scoring, ranking and opinion). The interim until the compliance
owner decides is the most restrictive reading: marks visible only to the item's author and only for colleagues who may
still open the record; no counts of a person's reading across records. REG-003 is a possible row; the compliance owner
decides applicability.

| ID | Question | Finding | Decision needed |
|---|---|---|---|
| P-01 | Is behaviour about a person recorded? | **Yes, staff behaviour**: which records a hub user follows, the mentions they send and receive, the items they mark as noted, and (in activity entries) the changes they make to records. No stakeholder data beyond what the records already hold | Compliance owner notes the purpose (working together on relationship records) — OI-F035-01 |
| P-02 | Who sees it? | A follow: its follower only. A mention: its author and recipient. A mark: its noter, and the item's author while the noter may still open the record. An activity entry: everyone who may open the record (as its change history). Party-only rows are enforced in F-006 and the mock (ADR-F035-03) | Compliance owner confirms Q5 (author sees names and dates) — OI-F035-01 |
| P-03 | Is anyone scored, ranked or profiled? | **No.** No count of a person's marks, follows or mentions is shown anywhere; no list of a record's followers; no "most active" view | None, if confirmed |
| P-04 | Is opinion about a stakeholder shown? | **No.** Opinion fields are never named or shown, even to column-profile holders (FR-010, A-05); sensitive field text never shown | None |
| P-05 | New personal data | Four new tables (data-model §1.5): hub-user ids and names (general-personal), record ids, times. No free text (Q2). "Not sent" outcomes only in the access log | Compliance owner: DC-10 — add the four tables to the NFR-PRV-05 procedure (find, correct, export) — OI-F035-04 |
| P-06 | Notice | The privacy notice gains a paragraph (FR-024, UI-08) | Compliance owner approves the words |
| P-07 | Leaves the organisation? | No. Nothing is sent; mentions stay inside the hub (FR-017, FR-022; P19) | None |
| P-08 | Retention | As the record (store default); rows are never deleted (stop following and take-away set a flag). Whether follows and marks of a leaver should be removed after leaving is **not decided** by any source | Compliance owner: retention of staff-behaviour rows (OI-F035-04), before G7 |
| P-09 | AI | No AI runs in the hub or a mock; nothing AI-suggested and unconfirmed appears (FR-009). The coding agent writes the pack's plan text under WVR-002, logged and screened (FR-032) | E09 check: the plan's provision now (R-18, TS-28); the text at G5 — OI-F035-05 |
| P-10 | Signed privacy review before pilot | NFR-PRV-01 | F-036 (carried) |
