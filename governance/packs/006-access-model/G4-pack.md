# G4 pack — 006-access-model — prepared by agent for human review

**Ready for review.** Tasks feedback 6 is applied exactly as decided, on top of feedback 1 to 5. The re-run analysis has **0 critical findings** and leaves no Proposal for you to confirm. G3 shows stale for the same eight plan documents as before. That is expected: the feedback says they are re-approved at this gate. Of those eight, only `data-model.md` changed in this pass, in two §11 sentences (the alias match rule, and `sys-001` committed at T031). This pack does not approve anything.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/006-access-model/tasks.md` | `24b12e5981441e663dcfad544d8b965573a91787fa4fafa119b7d0b471f10488` |
| `specs/006-access-model/analysis.md` (same as `governance/packs/006-access-model/analysis-report.md`) | `3f7c980f30979be8856b73e10a6c3ca7b3a5105cd9e17c8f5b41b6cef249b77a` |
| `specs/006-access-model/plan.md` (re-approval; unchanged in this pass) | `de79e3363aed7634076a810d1344d8c7ca93456c953c50f74c3e4bcea9b9e07a` |
| `specs/006-access-model/data-model.md` (re-approval; §8 `id`, §9 scope-change key, §11 seeded-user aliases, and in this pass the §11 alias match rule and `sys-001` timing) | `1be8ef66939603365a0cb63656d6c02af8f6d8855f49c801c221d77e6144c808` |
| `specs/006-access-model/threat-model.md` (re-approval; unchanged in this pass) | `6c068d69599994e98bdec5794f7341a1dd0289b4129236eb790fe9269c96c310` |
| `specs/006-access-model/research.md` (re-approval; unchanged in this pass) | `0e9e29285545eca67f2464fbddf23c9594e8c7c3f63844a614488b1436743c19` |
| `specs/006-access-model/quickstart.md` (re-approval; unchanged since feedback 1) | `054b1e244002f3321b78c6b2ddf5167b1243277fe509ebd4fb44e04bdd7923d3` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` (re-approval; unchanged since feedback 1) | `5e4b534297183f07f2e4d6eca6697b7e598e2bd798c730815fcdf710121c29f2` |
| `specs/006-access-model/contracts/access-model-port.md` (re-approval; §4 comment changed) | `c4bf0e5ef007885b175e8300d03190a163eeab03019bcdcc367d3d07bbe2de7c` |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` (re-approval; unchanged since feedback 4: `AccessLogEntryCreate` declares and requires `srih_accesslogentryid`) | `749a76b88a9f3204d91f6779049e0d962656bad9f9e07241a3c57cefdc9a6f51` |
| `test-strategy.md`, `privacy-assessment.md`, `architecture/ADR-004`, `docs/architecture/architecture.md` | Not in G3's hashed list. Hashes are in the `tasks.md` "Sources used" table, and `review/impact.md` lists each change |

**Stale approvals (Observed)**: `check_gate.py --feature 006 --gate G3` reports STALE for exactly these eight files: `plan.md`, `data-model.md`, `quickstart.md`, `research.md`, `threat-model.md`, `contracts/access-bff.openapi.yaml`, `contracts/access-model-port.md` and `contracts/record-store-access.openapi.yaml`. `spec.md` is unchanged, so G2 stays valid.

**F-008 files changed on purpose (item 3)**: T116 adds `access_repair` to the `rule` enum of `specs/008-audit-labels-security-monitoring/contracts/security-monitoring-mock.openapi.yaml` and to the `expectedAlerts` enum of `specs/008-audit-labels-security-monitoring/contracts/pack-additions.schema.json` (additive). T002 records this as a planned change. As decided, F-008's G3 for those two files is re-approved at F-006's code gate, not here.

## 2. Summary

**This pass (feedback 6):**

1. **Alias profiles fixed (item 1).** 001, 002 and 004 hold `se_lead` ("or `data_steward`" dropped). 003 holds `engager`. 005 holds `executive`, a business-view role outside `access.columnProfileRoles` that only reads, with `network`, `sensitive` and column profile false. 006 holds `support_admin`, with no scope, `hubWideClearance` `general` and column profile **false** (was true). That change is harmless: no test needs 006's column profile, and only `mock-shared-extensions.test.ts:24` pins it, in the test T031 (d) rewrites. A user matches a profile when its role set includes the profile's role and the other values are equal (T031 (c), T026, data-model §11).
2. **Accounts placed (item 2).** T029 places at least one account for each alias profile, as test configuration (A-04).
3. **Gap caught early (item 3).** T024 adds a failing test that each alias profile has a matching seeded user, with a refusal fixture that lacks the 005 account.
4. **`sys-001` timing (item 4).** T031 (f) commits `sys-001` with the eight team groups at 2.3.0. T035 raises the version to 2.4.0 without changing membership. T046 and data-model §11 say the same.

**Carried from feedback 5:**

1. **Blocker fixed by a design change (feedback 5 item 1).** `SEED-USER-001` to `-006` stay as stable alias ids. A generator-built table resolves each one to the lowest seeded hub user whose role, scopes, clearance and column profile match the old row, and `findSeededUser` looks up a `hubUserId` or an alias. `scripts/start-local.ts:119` and 28 of the 37 test files that name an alias do not change. `SEED-USER-999` is still refused with "Unknown synthetic persona". If no seeded user matches an alias, the generator fails and the implementer stops; the profile is not relaxed.
2. **`clearance` in both forms (item 2).** `UserAccessChanges.clearance` takes one level, applied to every scope held, or the per-scope form. `record-store-identity.test.ts:68` is unchanged. T026 tests both forms, each with a grant and a refusal.
3. **Narrowed (item 3).** T031 (e) is six files, one expression each: two alias-versus-`hubUserId` comparisons and the old rows' literal hub user ids. T046 changes no test that names an alias. The self-check found one gap, now fixed: from T046 the mock refuses business records to roles with no business `view`, so T046 also applies that rule in F-005's two independent visibility rules (`records-fixtures.ts`, `seed-access.ts`) and re-derives the answer key.
4. **Search before ticking (item 4).** T031 (g) runs the three searches and records the results in `implementation-notes.md`.
5. **Feedback 1 to 4.** Their decisions stand as recorded in `analysis.md`. The `seededPersona` lookup from feedback 3 and 4 is replaced by the alias table.

## 3. Trace coverage

- `check_traceability.py --feature 006 --stage tasks`: **Observed** `TRACEABILITY PASSED` after these edits.
- `check_gate.py --baseline`: **Observed** PASSED.
- Coverage by task is 100% (40 of 40). There are still 116 tasks; none was added or removed.

## 4. Decisions recorded at this gate

| Source | # | Decision | Applied in |
|---|---|---|---|
| Feedback 6 | 1 | Alias profiles: 001, 002, 004 `se_lead`; 003 `engager`; 005 `executive`, profile false; 006 `support_admin`, no scope, `general`, profile false; a match means the role set includes the profile's role | T026, T031 (c); data-model §11 |
| Feedback 6 | 2 | The directory places an account for each alias profile (A-04) | T029 |
| Feedback 6 | 3 | Failing test: each alias profile has a matching seeded user | T024, T031 |
| Feedback 6 | 4 | `sys-001` with the eight team groups committed in T031 at 2.3.0; T035 only raises the version | T031 (f), T035, T046; data-model §11 |
| Feedback 5 | 1 | `SEED-USER-001` to `-006` kept as alias ids resolved to seeded hub users; tests for alias resolution and for the unknown-id refusal | data-model §11; T002, T026, T031 (b), (c), T035 |
| Feedback 5 | 2 | `clearance` accepts one level or the per-scope form; both are tested | T026, T031 (b) |
| Feedback 5 | 3 | T031 (e) and T046 narrowed, each file named | T031 (d), (e), T046 |
| Feedback 5 | 4 | Search recorded before T031 is ticked | T031 (g) |
| Feedback 3 and 4 | 1 | The mock readers move from T046 into T031 (the `seededPersona` part is superseded by feedback 5); the tests that pin the loader, and every test naming `SEED-USER-00n`, change there too; F-005 and F-008 tests pass at the end of T031 | T002, T026, T031, T035, T046 |
| Feedback 3 and 4 | 2 | Scope-change event key from the bound action's `LogEntryId`; test with a repeated `x-request-id` | data-model §9; test-strategy T-EVT-02; T068, T077 |
| Feedback 3 and 4 | 3 | F-008's `pack-additions.schema.json` and `security-monitoring-mock.openapi.yaml` change is planned; their G3 is re-approved at F-006's code gate | T002, T116; this pack |
| Feedback 3 and 4 | 4 | `srih_accesslogentryid` is the BFF's `logEntryId` | data-model §8; `record-store-access.openapi.yaml`; port §4; T010, T011, T012, T019, T021 |
| Feedback 3 and 4 | 5 | Staff scope `none` is the absence of a scope; N1 to replanning | T034 |
| Feedback 1 and 2 | — | As recorded in the earlier packs; see `analysis.md` | unchanged |

## 5. For your attention (no open Proposal)

| # | Item | What the tasks do | Owner |
|---|---|---|---|
| 1 | Alias roles | Each alias profile names the role its F-005 tests need once T046 judges role rights: `se_lead` for 001, 002 and 004, `engager` for 003, `executive` for 005 (column profile false), and `support_admin` for 006 (column profile false, changed from true; harmless, see §2). A user matches when its role set includes the profile's role. T029 places an account for each profile and T024 tests that each has a match, so a gap fails a Phase 3 test. If the generator still finds no match, it fails and the implementer stops (G01); the seed is not changed to fit | Tech lead |
| 2 | T046 also changes F-005's two visibility rules | The business-view rule is applied in `records-fixtures.ts` and `seed-access.ts` in the same commit as the mock, so the 44-user canary and access tests keep passing (**Inferred**) | Tech lead |
| 3 | `contracts/record-store-access.openapi.yaml` changed (item 4) | One required property added to the create body; the row schema inherits it. This contract change is additive within F-006's own overlay | Architect |

Still owed and not due at this gate: DEC-F006-17 (the real Dataverse solution, next replanning); DEC-F006-04 shape confirmation (before sandbox); F-010 merge order (before G5); DEC-F006-18 dependency-cruiser rule (a person installs `pipeline/proposed/F-006-layering-rule.md`); N1 owner rule (next replanning); F-008's G3 re-approval for its two contract files (F-006's code gate).

## 6. Agent self-check

- Files written in this pass: `tasks.md` (T024, T026, T029, T031 (c) and (f), T035, T046, header, Sources used), `analysis.md`, `analysis-report.md`, `review/impact.md`, this pack and `data-model.md` (§11, two sentences). `spec.md` is unchanged. Nothing was committed.
- **Observed** in this pass: `check_traceability.py --feature 006 --stage tasks` PASSED; `check_gate.py --baseline` PASSED; `check_gate.py --feature 006 --gate G3` STALE for the same eight plan documents.
- **Not run**: `.specify/scripts/bash/check-prerequisites.sh` and Spectral (G3 decision 6). No build or test was run, because this is a tasks-stage change with no code.
- Stop events: none. The G3 staleness is expected by the feedback and is not a stop. INJECTION-SUSPECT: none.

Waiting for human decision on G4.
