# Spec changes made while resolving the checklist and the G3 feedback (F-004)

**Ready for review** — the spec was approved at G2 (`a2b74744958d`). The changes below are G2 change
requests: rows 1 to 3 were made while resolving `requirements-quality.md`, and rows 4 to 15 apply the
product owner's decisions at G3 feedback #1 (`review/plan-feedback-1.md`, 2026-12-01). The approver
re-approves the spec at the plan gate (G3). The current `spec.md` hash is `e47ecd0ebdc5`.

Each change was made only because a checklist item or a decision could not be settled in the plan. No
requirement was removed. Rows 4 to 15 reword requirements as decided, and add FR-037, Story 2 scenario 12
and SC-012.

| # | Checklist item | Spec location | Change | Why the plan could not settle it |
|---|---|---|---|---|
| 1 | CHK004 | SC-002, second sentence | Was: "All 25 of 25 Gov-Sim mailbox accounts are refused as "not signed in" (wrong issuer) with a valid token, in simulated mode and, when a person runs it, in sandbox mode, with 0 hub records returned." Now: simulated mode keeps 25 of 25 refused with a valid token; sandbox mode reads "no Gov-Sim account obtains hub data, whether the identity service refuses it at sign-in or the backend refuses its token". Source added: G2 approval note, 2026-12-01 | The G2 approver's note gives this wording; the spec text and the note disagreed, and a success criterion can only be changed in the spec |
| 2 | CHK036 | Success Criteria, new SC-010 | Adds a measurable criterion for sign-out and browser isolation, from FR-009 and the Q9 decision | Success criteria live only in the spec; FR-009 and Story 1 scenario 9 had none |
| 3 | CHK037 | Success Criteria, new SC-011 | Adds a measurable criterion for the log rule in FR-011 (outcome, reason, request identifier present; no name, email or token) | As for SC-010; FR-011 had no success criterion |
| 4 | CHK001 | FR-012; "Proposed entry for the permission register" (scope); O-01; clarifications "G3 feedback #1" | CON-01 uses one read-only application permission, now named `Directory.Read.All`; the narrower pair (`User.Read.All`, `GroupMember.Read.All`) is recorded as a change to put to the security lead before any client deployment | FR-012 is an approved requirement; the plan could not recommend two permissions against it |
| 5 | CHK012 | FR-012; O-01 | Sign-in uses one delegated entry, `access_as_user`; the web app does not request `User.Read` or any Graph permission; O-01 no longer lists `User.Read` and is due before G4 | FR-012 named `User.Read`; the plan makes no Graph call |
| 6 | CHK002 | FR-017; Story 4 scenario 4; Scope coverage rows SIM-MCK-12 and IT-47 (now "Covered in part") | F-004 proves the request identifier in two segments (web app to backend log; the context given to CON-01 to its diagnostics and the mock's request log); the full chain is carried to F-005 | FR-017 required one identifier from the web app through the backend and CON-01, which nothing in F-004 calls on a user's request |
| 7 | CHK003 | FR-014; Story 3 scenario 6 | The circuit opens after a call has failed all its retries and stays open for the period (the F-002 meaning); CON-01 makes no call during it | The spec's "keeps failing for a set period" and the F-002 breaker are different behaviours |
| 8 | CHK005 | FR-033; Story 5 scenario 10; scope coverage row SYN-GEN-06 | The named person's review is an approval record under `governance/approvals/004-sign-in-with-entra/`; the generation log holds its path and hash, never a name; the seed loader refuses a seed whose record is missing or pending, outside the generator's own tests | FR-033 said "before they are used" with no control and no place for a name |
| 9 | Review fix 4 | FR-033 | Group display names and job titles are derived mechanically from the SIM 6.2 persona names and the SYN 5.3 character roles and are never written by the coding agent | FR-033 forbids agent-written content in directory records; the plan had agent-written group names |
| 10 | CHK013 | New FR-037; Story 2 scenario 12; SC-012; Edge cases; Terms ("guest account"); FR-034 cross-reference; scope coverage rows NFR-SEC-A12 and SIM-TEN-02 | A guest account in a hub group is refused as "not allowed", even with a valid trusted-issuer token | The spec was silent, and a guest route would undo the two-tenant refusal of Gov-Sim accounts |
| 11 | CHK015 | FR-009; Story 1 scenario 5; scope coverage row NFR-SEC-A09 | The time-out is an idle time-out, measured from the user's last action | FR-009 did not say idle or absolute |
| 12 | CHK020 | FR-011; SC-011 | The identity service's sign-in log is the record of sign-ins the backend never sees, and the identity mock's request log in simulated mode (outcome, reason category, request identifier; no name or email) | The backend cannot log a sign-in refused before it reaches it |
| 13 | CHK043 | Terms paragraph before Story 1 (adds "mock token" and "guest account"); P-04 (due before G5); "Terms used" table | The four terms are defined in the spec for now; the glossary owner adds them before G5 | The glossary holds placeholders only |
| 14 | CHK044 | O-03 | The due point stays "before G4", and the tasks for FR-024 to FR-033 are ordered last | The invented name list does not exist and the coding agent may not write it |
| 15 | G3 feedback #1 | Clarifications ("Session 2026-12-01 (G3 feedback #1)"); header Status; Sources used | Records the decisions above and the feedback file | The record of who decided what and when |

Decisions that needed no spec change: CHK016, CHK017 (plan, threat model), CHK022, CHK025 (option B, plan-only
control), CHK026 (NFR-UX-09 already says "content review"), CHK042 (known limit in the plan), package
versions and licences (plan).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/spec.md` | Revised at G3 feedback #1; pending re-approval at G3 | `e47ecd0ebdc5` |
| `specs/004-sign-in-with-entra/review/plan-feedback-1.md` | G3 feedback #1, 2026-12-01 | `1c9634360db2` |
| `governance/approvals/004-sign-in-with-entra/G2.yaml` | G2 approval, 2026-12-01 | `e8c95060b710` |
