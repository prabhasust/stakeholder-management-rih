# G5 pack — F-033 migration import and knowledge — prepared by agent for human review

**Needs input.** 95 of 107 tasks are built and ticked; 12 are open. The full test run is **not green**, so T107 is not ticked and this feature is not done. Every result below is **Observed** on 2026-12-10 in this session unless marked **Inferred**. Simulated mode only; no tenant, no sandbox run.

## 1. What you are approving

The code and tests of F-033 as of this round. The implementer committed nothing. Reading order and the per-area guide are at the top of `specs/033-migration-import-and-knowledge/implementation-notes.md`; what a person must run or decide is in `sandbox-handoff.md`.

## 2. Summary in six lines

1. **Built:** staging, checking, acting on and loading migration batches; the OneNote import and capture review; knowledge sessions (plan, hold, proposals seam, confirm, close); list export to the user's own workbook; both connectors (CON-06, CON-07) and their mocks; the shared call guard (limiter, breaker, retries); seven ring-fence probe doors; architecture §21.8.
2. **Not met, for a person: NFR-PERF-10 check step.** The check step makes 44, 20 and 68 store calls for 5, 5 and 12 rows (budgets 18, 18, 39). Cause: F-014's duplicate search runs once per person row. Kept visible as an `it.fails` test. Fixing it changes a reused rule (G03).
3. **Held for F-020:** the AI part of FR-025, FR-022, FR-023, FR-055, SC-013, TS-40 (T082), with DEC-F033-01 and DEC-F033-02.
4. **Blocked:** the migration and knowledge screens are built and unit-tested but have no route (the navigation catalogue is human-owned; adding items breaks 18 F-010 tests). So T047, T053, T055, T087 and the browser work T097 to T099, plus the page-load part of T100, are not done.
5. **Failing tests this feature causes** (section 5): `required-values` (F-033's five added values are rejected by F-048's schema). One other (`assistant-source-check`) was caused and is fixed.
6. **Checks:** build, lint, type-check, residency and Graph scopes pass; full `npm test` failed; gitleaks not run; traceability fails on FS-R2-18 and NFR-INT-01 only (out of scope by `spec.md`).

## 3. Open tasks (12)

| Task | State | Why |
|---|---|---|
| T047, T053, T055, T087 | Not ticked | No route for the screens (blocked, navigation catalogue) |
| T082 | Not ticked | Held for F-020 |
| T097, T098, T099 | Not ticked | Need the screens routed in a browser |
| T100 | Not ticked | Call counts done (`tests/system/migration-call-counts.test.ts`); page-load budget and `test:perf:migration` need a route; NFR-PERF-10 check step is a known miss |
| T101 | Not ticked | Threat map written (all 28 STRIDE and 8 LINDDUN rows); security suite not fully green (section 5) |
| T106 | Ticked | Notes finished |
| T107 | Not ticked | Full `npm test` failed |

Ticked this round: T095, T096, T102, T103, T104, T105, T106 (and T078 to T094 earlier in the session).

## 4. Checks run in this session

| Check | Result |
|---|---|
| `npm run build` | ✔ |
| `npm test` (full, 2,593 s) | ✘ 59 failed tests, about 20 files (section 5) |
| `npm run lint` | ✔ |
| `npm run type-check` | ✔ |
| gitleaks | not run (permission settings refused it) |
| `check_residency.py` | ✔ 0 region problems, 12 unrecorded locations (OI-03 among them) |
| `check_graph_scopes.py` | ✔ 0 problems |
| `check_traceability.py --stage implement` | ✘ FS-R2-18 and NFR-INT-01 have no test (out of scope by `spec.md`: Release 2; live use is a client decision) |
| `tests/security`, run as a whole | 123 of 126 files passed on the second run; the rest are in section 5 |
| Probe regression (records, register, commitments, surfaces) | ✔ after one fix: `access-probe-records` timed out at 600 s with seven more doors; its set-up now raises the test rate limit (passes in 92 s) |
| `tests/infra` | 3 passed, 70 skipped by the suite (Bicep compiler absent); the skipped tests are not evidence |
| Spectral contract lint | not run (not installed; `.spectral.yaml` is human-owned) |
| TS-40 | skipped (held) |

## 5. Test failures, by cause

**Caused by F-033 and fixed (tests only, no assertion weakened):**
- `assistant-source-check`: the migration-batch fixture used free-text `source` and `status`; F-033's approved schema (CR-F033-01) made them enums. Values changed to `aria-extract` and `staged`. Passes alone.
- `foundation-scan`: my gateway unit tests held `token: "tok-1"`-style literals; now `test-only-...`.
- `access-probe-records`: set-up only (above).
- `access-mock-parity`: its F-021 allowance named `commitment-history.closureNote`; the mock reports `commitmentHistory.closureNote`. Not caused by F-033; corrected.

**Caused by F-033 and NOT fixed (needs a person, G03):**
- `tests/contract/required-values.test.ts`: F-033's T025 added `V-NOTES-PAGES`, `V-WORKBOOKS`, `V-ARIA-FILES`, `V-SESSION-TRANSCRIPTS` and `V-UNVERIFIED-AT-T` to `data/synthetic/reconciliation/local-required-values.json`. F-048's schema in `specs/048-local-data-pack-at/contracts/` rejects their `population`, `source.section` and `status` (15 errors). Fix options: extend F-048's schema (another feature's approved contract; I may not edit it) or change the values. T019 expects these ids, so this is a conflict between two approved texts.

**Pre-existing or unconfirmed:**
- `supplied-list-leak`: "Cecily Faraday", a name F-048's list rejects, is in the pack seed `sys-002.json` (pack 2.18.0, from F-025/F-026). F-033 changed no pack generator. F-033's `migration-answer-key.ts` also quotes that minutes text; a person should decide whether the key may keep the name.
- `commitment-reminder-read` and `-schedule`: fail alone; cause not traced. **Inferred:** date dependence (pack anchor 2026-12-01, run date 2026-12-10).
- `identity-seed-review`: two tests take about 6 s against the 5 s default timeout, alone as well as in the full run. **Inferred:** machine speed.
- `local-start*`, `*-offline`, `access-started-backend`, `assistant-mover`, `records-offline` and others: whole-system starts and nested suite runs in a loaded parallel run. Not re-run alone, so unconfirmed. `start-token`, `proxy-log`, `mock-boundary` and `interaction-every-surface` failed in a parallel run and pass alone.

## 6. Decisions still needed

| Item | Decision | Owner |
|---|---|---|
| NFR-PERF-10 check step | Read the visible people once per step and match in memory (changes F-014's reused rule), or accept the miss | Architect, G03 |
| `required-values` | Extend F-048's schema enums, or change F-033's five values | Architect and F-048 owner, G03 |
| Navigation items for `migration` and `knowledge-sessions` | Add to the human-owned catalogue (breaks 18 F-010 tests, which must then change) | Product owner and tech lead |
| OI-01 and DEC-F033-03, DEC-F033-04 | Permission-register entries for OneNote and own-drive workbooks (proposed delegated `Notes.Read`, `Files.ReadWrite`; no scope string is in code) | Security lead |
| Name in the pack seed | Pack's "Cecily Faraday" against F-048's rejected list | Data owner |
| Contract lint, dependency rule, participant search, OI-06, the "scope" wording | See `sandbox-handoff.md` section 3 | Named owners there |

## 7. Changes since last approval

Plan documents changed by T002 (`research.md`, `contracts/notes-workbooks-ports.md`, `threat-model.md`, `data-model.md`, `plan.md`) make G3 report STALE for those files only. `tasks.md` changed only by ticks, so G4 reports STALE for it. Both are re-approved at this gate (AGENTS.md "Stale approvals during implement and converge"). No `spec.md` or OpenAPI contract was changed.

## 8. Agent self-check (prompts/author-self-check.md, implement list)

- Counts match the spec: 24 doors (door inventory test), 28 STRIDE and 8 LINDDUN rows mapped.
- Behaviour implemented, not named: the 501 placeholders are gone; the not-built list is empty (T095).
- Each test failed first: recorded in the round notes where captured; where it was not captured the notes say **Inferred**; the "First failing run" table is **not complete** for every task (stated in the notes).
- Responses are checked against the contract by the contract tests; Spectral not run.
- Unsafe things not reachable: probe test with canaries passes; no scope string in code; no secret; no connector set to `live`; no deploy.
- `tasks.md` changed only by ticks. `implementation-notes.md` has "How to read this change" and lists plan documents updated.
- **Checks do not all pass** (section 4). That is the open point.
- No commit, push, branch or PR. No human-owned file edited. No dependency added. Delegation: none.
- Injection suspects: none.

## 9. Recommendation (the agent's, not a decision)

Do not pass G5 yet. Decide the two G03 items in section 6 (`required-values` and the NFR-PERF-10 check step), re-run the failed files alone, and route the screens before T097 to T100. The 95 ticked tasks can be reviewed meanwhile.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/033-migration-import-and-knowledge/spec.md` | G2-approved | 92cc668ae574 |
| `specs/033-migration-import-and-knowledge/plan.md` | G3 (T002 edits) | e399ebda143f |
| `specs/033-migration-import-and-knowledge/tasks.md` | ticks only | 96d6ef20dc71 |
| `specs/033-migration-import-and-knowledge/implementation-notes.md` | this round | 04eb00a119a6 |
| `specs/033-migration-import-and-knowledge/sandbox-handoff.md` | T104 | 682eb7402e40 |
| `.specify/memory/constitution.md` | current | b181f3125d7d |
