# spec gate feedback #1

Spec feedback 1 for F-016 (coordinator agent under DLG-001, as amended f0d00dc, 6 Dec 2026).

Spec review pass 1 found 1 blocking issue. All five clarification defaults (Q1 to Q5, option A each) are accepted as written.

**Blocking: archive and soft delete (A-06, Story 3 scenario 10, FR-014, coverage row BRU-10).**
FS 2.2 gives SRIH S&E Lead "Soft delete" and SRIH Data Steward "Archive", and BRU-10 says records are "archived, not deleted". The spec says no source asks for either. Decided: follow the baseline.
1. Correct A-06 and Story 3 scenario 10 so they say what FS 2.2 and BRU-10 grant.
2. Add a requirement, with scenarios, for two actions on an interaction in the user's scope: S&E Lead soft delete and Data Steward archive. Each is audited and reversible by the same role. An archived or soft-deleted interaction leaves every timeline, list, search and filter, and stays in the change history. A draft is never archived or soft-deleted by anyone but its owner. Hard delete is never offered.
3. Add pack cases for both actions to FR-031, with answer-key rows.

**Worth fixing (decided):**
- FR-014: read "Owned stakeholders" (FS 2.2) as interactions of stakeholders the Relationship Owner owns. Add it to `clarifications-pending.md` as Q6, with that default and the narrower "interactions they own" as the other option.
- FR-014, FR-019, FR-020: add one sentence saying only a draft's owner can read or update it. This holds for every role, S&E Lead included.
- FR-009, Story 8 scenario 3: a future-dated draft shows in "Upcoming and overdue" for its owner only.
- Story 8: check that the pack has the overdue commitments the test needs. If it does not, add them to FR-031 (generator and answer key, never by hand).
- FR-011, FR-029: list "access probe", "canary sweep" and "one start command" as proposed glossary terms.
- A-05: no change. The person checks the rebuilt F-013 timeline text at G2.

Do not change any other requirement. Then stop at the spec gate.
