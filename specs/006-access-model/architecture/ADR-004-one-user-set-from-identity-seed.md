# ADR-004 — One seeded user set, derived from the identity seed; team groups added; pack version 2.4.0

- **Status:** proposed (the tech lead accepts at G3; DEC-F006-05). Changes F-003's generator, F-004's directory plan and seed, F-005's personas and F-043's cast derivation (test data only).
- **Requirements driving it:** FR-019 to FR-024; D2, D4; SIM §6.2; SYN §5.3; SYN-SEED-01, SYN-SEED-04; SIM-MCK-14.
- **Context:** **Observed**: `sys-001.json` has 43 `hub_user_active` accounts and 12 groups (ten role groups, the probe group, "SIM Others") but no scope or clearance group; `seeded-users.ts` is hand-written with 6 users, a single clearance and no roles; F-043's `simulation-cast.ts` names its own roles and scope strings. Under D2 roles, scopes and clearance come only from token groups, so the seed needs groups for scopes and owning teams.
- **Options considered:**
  - **A. Extend the directory plan** with two scope-team groups and six owning-team groups (one per scope and level); derive `seeded-hub-users.json` from `sys-001` and the seeded settings; make `seeded-users.ts` a loader; map F-043's cast to seeded users and the four-value scope vocabulary in the reconcile step. Pack 2.4.0 (F-008, merged first, set 2.3.0); all 24 seeds re-derived.
  - **B. Keep the hand-written users and add roles.** Cons: two user sets (breaks D4) and hand-written test data (breaks FR-019).
  - **C. Give users a clearance attribute instead of groups.** Cons: breaks D2 (groups are the one source).
- **Decision:** A. Accounts beyond the SIM §6.2 numbers are kept and marked `outsideSim62` (D4); the pack records 39, 45 and 43.
- **Consequences:** every mock reloads its seed at 2.4.0; F-004's identity tests see eight more groups (no change to their outcomes: the new groups are hub groups only if listed in the profile's `identity.hubGroupIds`, and the simulated profile gains them); F-008's `staff-accounts.ts` (merged) is reconciled to the identity seed: each account's `directoryId` and `scope` come from a seeded hub user holding its role, and the reconcile step fails on any user or scope the seed does not hold (tasks feedback 2 item 3; tasks T026, T034). The pack version is 2.4.0; if F-007 merges 2.4.0 first, F-006 takes 2.5.0 and the coordinator reconciles (tasks feedback 2 item 8).
- **Reversal:** revert the merge; pack 2.3.0 (F-008's), its 24 seeds and the hand-written file return together.
- **Sources:** spec (`96fd3dc3aafd`); SIM v1.5 (`8c40d051c99b`); SYN v1.3 (`dcb73641ab2f`); F-005 ADR-004.
