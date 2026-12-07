# F-028 Implementation Notes: Ask in Plain English and Copilot Assistant

Branch `sdd/F-028`. Nothing is committed, pushed or opened as a pull request by the implementer (implement-guardrails). Evidence is **Observed** (run in this session) unless marked **Inferred** or `not run`.

## Where this run stands

_The reading guide is the one section "How to read this change (T036)" below; there is only one._ Implement resumed after the G10 ruling in `governance/approvals/028-ask-in-plain-english/G4.yaml` (7 Dec 2026), which supersedes the two stop notes `2026-12-07-F-028-pack-version-review-records.md` and `2026-12-07-F-028-converge-not-ready.md` (both kept). The pack stays at **2.8.0** during the build; the bump is a recorded step at the rebase before G5. **Version at the rebase (coordinator ruling at pr feedback 1):** F-050 merges first and takes 2.9.0; F-028 then takes the next free version, **2.10.0**, at its own rebase, and the coordinator drafts the GEN reviews for the product owner. Earlier lines below that say "2.9.0" for F-028 were written before that ruling and are superseded by it.

## Base values (T001, all **Observed**)

| Item | Value |
|---|---|
| `packVersion` in `data/synthetic/config/pack.json` | `2.8.0` |
| `main` pack version | `2.8.0`. F-050 merged to `main` (PR #13) and did **not** take `2.9.0`; so the next free minor for T007 is **`2.9.0`**. Re-read at T007. |
| Branch relation to `main` | `main` is 6 commits ahead of `sdd/F-028`; no merge was made here (not asked for) |
| Test users in `data/synthetic/assistant-answer-key.ts` `ASSISTANT_TEST_USERS` | `networkEngagerSensitive` `…ac15e6d010c5`, `executiveBothScopes` `…1c38d549135e`, `hubAdministrator` `…3e7f5db32526`, `retailEngagerGeneral` = `ACCESS_019.hiddenFrom`. The first three are present in `seeded-hub-users.json`; none changed |
| Files in `data/synthetic/seeds/` | 25 (tests read the count, never a literal) |
| `npm ci --ignore-scripts` | run once because the worktree had no `node_modules`; lockfile unchanged |
| `npm run build`, `lint`, `type-check` on base | pass |
| `npm run generate`, `validate`, `reconcile` on base | pass; generate produced no diff in tracked files (deterministic) |
| `npm run probe` on base | prints `result=incomplete` (`recordDoors=not-tested assistantDoor=not-tested`): the record and assistant doors are not tested until the system is started. Recorded as the base state, not a failure of this feature |
| `npm test` on base | 715 of 717 files passed, 6,192 tests passed, 3 failed (`tests/system/start-command.test.ts` among them: `listen EADDRINUSE 127.0.0.1:3000`). **Inconclusive**: I ran `npm run probe` and other commands at the same time, which took the port. Not re-run on a quiet machine, because T007 then changed the base. The run took 827 s, so full runs are kept for T036 |
| OI-02 (security lead's confirmation of DEC-F019-05) | **Open**. Due gate moved from G4 to G5 (tasks feedback 1, as F-019 decided). DEC-F019-05 stays fail-closed meanwhile. Recorded here and in `plan.md` OI-02 row (line 376) only. `spec.md` still reads "Before G4" until a person re-approves G2 at G5 |

## First failing run

| Test id | Task | First failing run (command and output) | Kind |
|---|---|---|---|
| T-CTRD-02 (new files) | T002 | The contract files already exist as planned, so the suite passes on them (10 tests). Its two "loses `x-data-class`" tests plant the fault in a copy and must see it named: `Problem.detail: no x-data-class`. Strict mode without the keyword registered is refused (`/x-data-class/`) | passes on planned files; fault planted in a copy |
| T-CTRD-01 (a), (c), (d) | T003 | `npm test -- tests/contract/declined-contract.test.ts` against F-019's 1.1.0 files: **13 of 23 failed**, e.g. `/outcome must be equal to one of the allowed values` (a declined body refused), `must NOT have additional properties` (`comparedPairId`), `plantStatements/0 must be equal to one of the allowed values`. Two "refuses" tests (answer text and reason on a declined body) pass on 1.1.0 for the wrong reason (`declined` is not in the enum yet); after T004 they pass because of the `allOf` rule | failed first |
| T-CTRD-02 (F-019 files) | T003 | The guard `tests/contract/f019-data-class.test.ts` plants one untagged property in an in-memory copy of each of the four files and sees it named (`plantedWithoutTag: no x-data-class`, 4 of 4). The guard already passes on the unchanged files, because F-019 tagged every field; it is there to hold after T004. Observed 8 of 8 pass before and after T004 | guard; planted fault caught |

| T-PACK-01 | T005 | `npm test -- tests/unit/assistant-seed.test.ts tests/unit/assistant-prompts.test.ts tests/unit/assistant-key-isolation.test.ts` before any generator change: **26 failed, 32 passed**. T-PACK-01 e.g. `expected [] to have a length of 79`-style failures (the seed holds 65 questions, no new kind, no `assistant.suggestedQuestions` row) | failed first (missing data) |
| T-PACK-02 | T005 | same run: no record trap in the records seed (`carriers.length` 0, then `prompts()` fails with `ENOENT … plants/assistant-prompts.json`); the existing "each plants.json trap is cited" case passes on the base seed | failed first (missing data) |
| T-PACK-03 | T005 | same run: `ENOENT: no such file or directory, open 'data/synthetic/plants/assistant-prompts.json'` (5 of 8 fail); the byte-identical rebuild case passes on the base pack | failed first (missing file) |
| T-PACK-05 (SB-06) | T005 | same run: the three "a test seed with … planted fails the build" cases fail (no SB-06 rule yet); the "holds none in the seed" case passes on the base seed because of the position-version exception under "Decisions taken by default" | failed first (rule missing) |
| SB-07, SB-08 | T005 | same run: the SB-07 and the two SB-08 tamper cases fail (rules missing) | failed first |
| T-AKEY-01 | T005 | same run: 4 of 5 cases fail (no entry for any new question); the "declined / person-fact answered" cases assert counts first so they cannot pass on an empty set | failed first (missing data) |
| T-SEED-01 version | T005 | same run: `expected '2.8.0' to be '2.9.0'` (next minor after the base 2.8.0, computed, not hard-coded) | failed first (T007) |
| T-AKEY-02 | T005 | `tests/unit/assistant-key-isolation.test.ts` passes at once (6 of 6): no file under `apps/`, `services/`, `connectors/` or `mocks/` names the answer key today. The fault is planted in memory (two planted files that read the key are named, a harmless one is not) | passes on the base; fault planted |

## Plan documents updated

- `specs/028-ask-in-plain-english/plan.md` (T001: OI-02 due gate "Before G4" → "Before G5", row at line 376 only)
- `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` 1.1.0 → 1.2.0 (T004, CR-F028-01)
- `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` 1.1.0 → 1.2.0 (T004, CR-F028-02)
- `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` 1.1.0 → 1.2.0 (T004, CR-F028-02)
- `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` (T004, CR-F028-03)
- `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` (T004, CR-F028-04)

- `specs/019-assistant-connector-and-ai/mock-specification.md` (T009: AST-01 to AST-12, `duplicate` row, what it leaves out)
- `specs/019-assistant-connector-and-ai/connector-specification.md` (T011: §7 two new rows, §9 tests, §10 what the simulation cannot prove, §12 certification checklist)
- `mocks/assistant/SPEC.md` (T009, version 1.1.0, order of checks)
- `specs/028-ask-in-plain-english/plan.md` (T019: line 185 path `apps/web/src/features/shell/Shell.tsx` → `apps/web/src/features/shell/components/Shell.tsx`)
- F-010 shell code (for its code owner at G5, T019): `Header.tsx`, `BottomBar.tsx` and `Shell.tsx` now render the Ask button in the reserved `ask` place when an Ask pane provider exists. **Corrected at T019 (later run):** the first search was wrong. `tests/e2e/shell-frame.spec.ts` ("no search, Ask, capture count or notification control exists yet") did assert the reserved `ask` place; the e2e run failed on it, and the test is now updated (see the list below).
- F-010 test updated (T019, for F-010's code owner at G5): `tests/e2e/shell-frame.spec.ts` — the test now says the header's `ask` place holds `header-ask`; the search, capture and notification places are still reserved and empty.
- F-006 and F-043 files (T021, for their code owners at G5): `tests/security/ring-fencing-surfaces.ts` (surface `ask-pane`, `builtBy` gains `"F-028"`), `tests/security/access-ring-fencing-pack.test.ts` (the exact surface list gains `ask-pane`, and its mover check is the `read` check, as F-019 did for `assistant`), `mocks/ring-fence-probe/door-registry.ts` (`NOTHING_GIVEN` gains `declined`).
- Shared test set-up (T027, additive): `tests/helpers/started-system.ts` (the assistant controls gain `controlCredential`) and `tests/e2e/global-setup.ts` (exports the assistant run, its credential and the hub administrator's token to the specs, and sets CON-11's attempt limit to 8,000 ms for the e2e run, as F-019's T-FLT-01 does). `vitest.assistant-offline.config.ts` gains an `ASK_OFFLINE=1` switch (T028). `package.json` gains the script `test:perf:ask` (no dependency).
- `specs/028-ask-in-plain-english/quickstart.md` (two lines corrected after walking it, T035) and `docs/architecture/architecture.md` §13 (status line, T035).
- `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` (T006, additive)
- `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-.../access-change-answer-key.schema.json`, `directory-change-records.schema.json` (T007, packVersion const 2.9.0)

## Not built and handed on (T031)

- **No index and no keyword search** (FR-027): F-028 built none, and has no test for it, as the spec says. **Observed:** the diff against `main` under `services/` and `connectors/` holds `answer-view.ts`, `server.ts`, `suggested-questions-route.ts`, `port.ts` and `reply-reader.ts`; a search of those and of `apps/web/src/features/ask/` for `keyword` and `search index` finds none. No document page was added. The carrier note for F-051 stays open (P-04, OI-01; the G02 report is due before G5).
- Out of scope, with their carriers: NFR-AI-02 and NFR-AI-03 (F-036), NFR-AI-09 spend cap (F-034), NFR-AI-11 and NFR-AI-12 (a person at G7), FS-ACC-10.
- Nothing is set live and no tenant is signed in to (NFR-INT-02). The pane sends nothing and saves nothing on its own (BI-018, BI-019; T-WRITE-01 passed in `ask-pane-core`/the write cases of T015).
- **Not built and not claimed satisfied:** the seven-year rule for AI query entries (DEC-F028-07; proposed carrier F-036).
- **Partly met, stated as such (also for the G4 record):** FR-012 (document sources are listed with a hub link, but the link opens a page only when F-024 merges, DEC-F028-06); FR-015 and FR-022 (the declined outcome and its AI query entry are built, but the seven-year retention of AI query entries is not, DEC-F028-07). OI-02 moved to G5 (T001) and is still open.

## Security, threat-model and residency checks (T032)

| Check | Result |
|---|---|
| `python3 governance/scripts/check_residency.py` | **Observed:** `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)` (the 12 are systems F-028 does not touch) |
| `python3 governance/scripts/check_graph_scopes.py` | **Observed:** `GRAPH SCOPE CHECK PASSED: 0 problem(s)`; no new scope |
| `npm run probe` | **Observed:** prints `result=incomplete … recordDoors=not-tested assistantDoor=not-tested`, as on the base (T001): the probe's record and assistant doors need a plan from a started system. The assistant door is run by `tests/security/assistant-ring-fence-probe.test.ts` (passes) and the `declined` handling by `tests/security/ask-pane-ring-fence.test.ts` (passes). `npm run probe` is **not a pass** and is not claimed as one |
| Secret, key or application-only permission in `apps/web` | **Observed:** a search of `apps/web/src/features/ask` for `secret`, `apikey`, `password`, `bearer` and `http(s)://` finds nothing outside the generated types; the web app's only calls are the two BFF calls (`ask-client.ts`), so **no direct call to a service** (NFR-INT-06) |
| `gitleaks` | **not run**: not installed here. A person runs it by G5 |
| Spectral on `contracts/ask-pane-bff.openapi.yaml` | **not run**: not installed (`node_modules/.bin/spectral` absent). The tech lead runs `spectral lint` by G5 (T002) |
| Threat-model rows | The security, privacy, connector and AI rows map to tests of this feature (`tests/contract/*`, `tests/integration/ask-*`, `tests/unit/ask-*`, `tests/e2e/ask-pane-*`, `tests/security/ask-pane-ring-fence.test.ts`) or to a named person's check in `sandbox-handoff.md`; I did not re-derive the row-by-row table here: **Inferred**, to be checked by the reviewer against `threat-model.md` |
| T-HAND ids | T-HAND-01 to T-HAND-08 all appear in `sandbox-handoff.md` (written at T026) |
| `python3 governance/scripts/check_traceability.py --feature 028 --stage implement` | **Observed: FAILED** on "Requirements without tasks: NFR-030, NFR-034". These two ids are in `traceability.md` only; tasks feedback 1 told the author to drop them from the tasks and `tasks.md` has none. `tasks.md` is approved and not edited here; the author of `traceability.md` fixes it |

## NFR verification (T033)

| NFR | Test that ran, result in this run | What a person adds (owner; gate) |
|---|---|---|
| NFR-001, NFR-PERF-05 **[Proposed, not binding]** | T-SPEED-01 `npm run test:perf:ask`: 79 of 79 seeded questions within 30,000 ms (median 75 ms, slowest 343 ms). Mock speed only | Real timing against the real agent (T-HAND-06); test lead, before any user has sandbox access |
| NFR-002, NFR-UX-01 | T-AXE-01 at 1280, 1000, 375 px in both forms: 0 violations (6 tests passed); T-KBD-01 and T-SR-01 passed | Independent audit; F-036, before release (G7) |
| NFR-003, NFR-AI-01 | `tests/unit/assistant-configuration.test.ts` (T-CONF-01) 18 of 18 passed: `crossRegion: false`, location fields. `not run` in the sandbox | Location of the service and model recorded by a person (F-019 OI-02), then T-HAND-07; before sandbox access |
| NFR-004, NFR-INT-09 | T-OFF-01 `tests/integration/ask-offline.test.ts` 2 of 2 passed (a run with one outbound call fails and names the host; F-028's tests pass with the network blocked); browser part passed (no address outside this computer) | — |
| NFR-AI-04 | T-CONF-01, T-CONF-02 passed; T-FENCE-03 passed (4 users) | Configuration review on the loaded agent (T-HAND-07); architect |
| NFR-AI-05 | T-FENCE-01 (200 of 200), T-FENCE-02 (4 users), T-FENCE-04 passed | IT-33 in the sandbox (T-HAND-03); security lead |
| NFR-AI-06 | T-PANE-03 and T-MSG-01 passed | 100-output sample; product owner, F-036 (G7) |
| NFR-AI-10 | T-CONF-01, T-CONF-03 passed; release notes name configuration `1.0.0` | Release notes at G7 |
| NFR-AI-13, NFR-SEC-L01 | T-DECL-03 and T-DECL-06 passed (entry written). **Seven-year retention not built, not claimed** | T-HAND-08 (platform 90 days); F-036 proposed for the seven-year rule |
| NFR-AVL-10 | T-MSG-02: with `down`, `bad_data`, `slow`, `throttled`, AI off and a lost network the pane shows its fixed message, no label, and the hub still answers (7 browser tests passed) | — |
| NFR-UX-02 | T-TEAMS-01 passed at 1280 and 375 px (same replies, name and icon; `frame-ancestors` lists Teams hosts only, no `*`) | A real Teams client run (F-010 H9); test lead, G7 |
| NFR-UX-03 to 07, 09, 10 | T-AXE-01, T-SR-01, T-KBD-01, T-LAYOUT-01 (3 widths), T-WORDS-01 (16 messages) passed | Year 8 wording review; product owner, G5 |
| NFR-RF-01, NFR-RF-04 | T-FENCE-04 passed (surface test, probe door classifier) | Sandbox IT-35; security lead |
| NFR-AI-07, NFR-AI-08, NFR-AI-13 quality/injection on the real agent | `not run`: needs the real agent (T-HAND-04, T-HAND-05) | Product owner and security lead, before release |
| NFR-DAT-10 | **Not met by this feature** (option A, FR-027); no test claimed | The search feature's test set |
| NFR-INT-02, NFR-INT-06, NFR-INT-11 | No connection made; no direct call added (section above); the sandbox hand-off lists T-HAND-01 to 08 | Approval record for SYS-009 (F-019 OI-01); test lead |
| NFR-ARC-01 | T-MEM-01 and T-MEM-02 passed (storage, address and logs empty; abort on close and sign-out) | — |

## Regression guards and mutations (T020, T022, T027)

These tests were written after the code they check, so they could not fail first. For each, one mutation was made, the test run and the mutation reverted (`git diff` shows the file back as it was).

| Guard | Mutation | Result |
|---|---|---|
| T-MSG-03 (`ask-pane-ring-fence.spec.ts`) | A reason line next to the fixed message in `ReplyView.tsx` | Failed as it should: left-over text `MUTATIONreason:outsideyourscope` |
| T-FENCE-02 | A canary token appended to the answer text in `ReplyView.tsx` | Failed as it should: `CANARY-N2-MUTATION-0000` named |
| T-TEAMS-01 parity | The Teams form's heading icon changed in `AskPane.tsx` | Failed as it should: icon `search` against `ai` |
| T-FENCE-01, T-FENCE-03, T-FENCE-05 | **Not run.** The mutations need changes inside the ask route, the source check and the record door; I judged them too invasive to make and revert safely in this run | A reviewer runs them, or accepts the guards as written. T-FENCE-01 passes 200 of 200; T-FENCE-05 passes (200 before the move, 404 `not_found` after) |

Note on the wip snapshots: the workflow's 15-minute snapshot commit can capture a mutation mid-run (HEAD held the T-FENCE-02 mutation line for a time). The working tree is the reverted, correct state.

## Deviations and findings of this run

- **Tests written after the code:** T015, T020, T022, T027 and T029 specs were written against code that already existed (T014 to T019 built the pane first), so most passed at the first full run. The ones that failed first for a real reason: the surface and probe tests (T-FENCE-04, before T021), the offline wrapper (T-OFF-01, before the config switch), the 375 px layout (see below), and F-010's `shell-frame.spec.ts` (after the Ask button).
- **Bug found by T029 and fixed (T030):** on a narrow screen the pane's fixed bottom gap covered the bottom bar on a short page, because the bar is `position: sticky` and sits part-way up a tall screen. `useAboveBottomBar` now sets the pane's bottom edge from the bar's top; the 375 px layout test passes at 900 px high. `useReturnFocus` was split out of `AskPane` as the task names it.
- **Test bugs fixed:** the first T-FENCE-02 read the whole pane, whose earlier exchanges hold other answers (now the newest exchange only); the key says the access plant's hidden-from user gets `no_sources_found`, not `answer_withheld`, so T-MSG-03 asserts the key's outcome and its fixed message; the Teams icon check compared a `svg` count (the icon is a `span[data-icon]`) and now compares `data-icon`.
- **Found by the full `npm test` and fixed:** (a) `Shell.tsx`, a component, imported the `AskClient` type from an `api/` module, which the rule `components-do-not-call-the-api` forbids (`web-direct-call-boundary` and `mock-boundary` failed); the type is now re-exported from `AskPaneProvider.tsx`. (b) The first load grew past F-010's budget (176,705 against 173,532 bytes gzip); the pane (`AskPane`) is now loaded with `React.lazy` when first opened.
- **Superseded by "Pr feedback 1" below (bundle budget):** `lazy-ask-client.ts` and its test no longer exist, and `send` is now in its own on-demand file. The text in this bullet and the next one is the history.
- **Narrowed in the later run (Observed):** the provider now holds only open or closed. The exchanges, the question in flight and the suggestions moved into `hooks/useAskSession.tsx`, which the lazy `AskPane` loads, and the app builds `createLazyAskClient` (`api/lazy-ask-client.ts`), which fetches the real client on first use. `AskPane` is also a default export so the shell's `lazy` loads it directly. `bundle-size` now reads **173,716 against 173,532: 184 bytes over** (was 2,042). A split of `send` out of `shared/api/bff-client.ts` was tried and reverted (it made an import cycle and saved 79 bytes). The rest is the provider, the Ask button in the header, bottom bar and Teams bar, and `send` in the shared client, all of which the first page needs. Tests added: `tests/unit/lazy-ask-client.test.ts` (3). Sign-out still empties an open pane (`ask-pane-memory`, `ask-pane-*` unit and e2e tests pass).
- **CLOSED at pr feedback 1 (see below); history:** (was OPEN, still over; earlier figure: 2,042 bytes gzip) (175,574 against 173,532, **Observed** `tests/performance/bundle-size.test.ts` after the lazy load). The remainder is the provider, hook, client, messages and button, which the header needs at first load. The budget is F-010's approved base +20% (`specs/010-web-app-shell/implementation-notes.md` "Bundle budget"); changing it, or splitting the provider further, is a decision for F-010's code owner and the tech lead. PROPOSAL: re-measure the base on `main`, then raise the budget to cover the pane, or lazy-load the provider's question hook. T036 stays unticked for this reason.
- **Test bugs fixed in the new T015 specs:** the suggestion's `innerText` is upper-case from the button style (now `textContent`); `getAttribute` on a missing message waited the full test timeout (now checks the count first).
- **Nested offline wrappers:** in the full run, `records-offline` failed with a nested `internal-people-sync` failure; that test passes alone (6 of 6) and the wrapper is not touched by this feature. It failed the same way in the earlier full run (00:30, above). Re-run alone below.
- **Port 3000 held by another feature's run:** at the start of this run the browser suite could not start (an F-050 Playwright run held 3000). I waited for it to end (checked by `pgrep`), then ran. I did not stop it.
- **T-HAND and sandbox:** nothing here proves access rules, AI behaviour or report security against real services; the mocks apply a copy of the rules (early warning).

## Closing results (T036, earlier run: SUPERSEDED)

_Superseded by "Pr feedback 1" below. Its open items (`bundle-size` failing by 184 bytes, `start-command` on port 3000, `probe` incomplete, traceability on NFR-030 and NFR-034, T032 and T036 unticked) are all closed there with new Observed results; read the final table "T036, closing (all Observed, final code)"._

| Command | Result |
|---|---|
| `npm run build` | pass |
| `npm run lint`, `npm run type-check` | pass |
| `npm test` (full, before the two fixes above) | 4 files failed: `bundle-size` (real, **open**), `mock-boundary` and `web-direct-call-boundary` (real, **fixed**, pass now), `records-offline` (nested `internal-people-sync`; passes alone) |
| After the fixes: `web-direct-call-boundary`, `mock-boundary`, `tests/unit/shell` | pass |
| `records-offline`, `tests/security`, `internal-people-sync` re-run alone | pass (`proxy-log` failed once under load and passes alone, 5 of 5) |
| `bundle-size` | **FAIL**, 175,574 against 173,532 bytes gzip (open item above) |
| `npm run test:e2e` (whole suite) | 399 passed |
| `npm run test:perf:ask` | 1 passed (79 of 79 within 30,000 ms) |
| `npm run validate`, `npm run reconcile` | pass (count 64) |
| `check_residency.py`, `check_graph_scopes.py` | pass |
| `npm run probe` | `result=incomplete` as on the base: **not a pass** |
| `check_traceability.py --feature 028 --stage implement` | FAILED on NFR-030, NFR-034 (in `traceability.md` only; not mine to edit here) |

**Later run (Observed):** `npm run lint`, `npm run type-check` pass; `npm test` (full): the boundary tests (`mock-boundary`, `web-direct-call-boundary`) pass; `bundle-size` **fails by 184 bytes**; `start-command` fails with `EADDRINUSE 127.0.0.1:3000` (another run holds the port); `internal-people-sync`, `register-tree`, `records-offline`, `hosting-template-*` failed in the full run and **pass alone** (load, not this feature). `npm run test:e2e -- ask-pane shell`: 233 passed, 1 skipped. `npm run probe` exits 1 with `result=incomplete`, as on the base.

**Unticked, and why:** T032 (its test says `npm run probe` passes; it prints `incomplete` and exits 1, as on the base). T036 (the first-load budget test fails by 184 bytes, `start-command` could not bind port 3000, and the traceability script fails on NFR-030 and NFR-034, which are in `traceability.md` only). Everything else is ticked with a passing run behind it. **For a person:** F-010's code owner and the tech lead choose between raising the 173,532-byte budget (PROPOSAL: re-measure the base on `main`, then raise it by the pane's share) and cutting 184 bytes more from the shell wiring; the author of `traceability.md` drops NFR-030 and NFR-034.

## Pr feedback 1 (coordinator, 7 Dec 2026): what was done, all **Observed** in this session unless marked

**T037, bundle budget (closed).** The budget is not raised (173,532 bytes gzip, F-010's number).

| Measure | Bytes gzip |
|---|---|
| Recorded before (earlier notes, before the lazy pane) | 175,574 |
| Before this round (fresh build at the start of the session) | 173,716 (184 over) |
| After this round (final, after the cycle fix below) | **173,496** (36 under) |

What moved out of the first load: (1) the code behind `send` in the shared client is now `shared/api/bff-send.ts`, fetched on first use (`createBffClient` imports it when the pane first sends); (2) the provider now holds the shared backend client (`bff`), not an Ask client, and the pane's own code builds the Ask client (`useAskSession`), so `api/lazy-ask-client.ts` and its test are gone (its checks live on in `tests/unit/ask-client.test.ts`, against `createAskClient`); (3) `useAskPane`, the version that throws outside a provider, is its own file `ask/useAskPane.tsx`, used only by the pane; the button uses `useOptionalAskPane` and shows nothing without a pane; (4) the provider is plain functions with two stable refs (`sessionReset`, `opener`) instead of memoised callbacks, and `openPane` takes the opener the button names (the `document.activeElement` fallback had no caller); (5) `sendMe` spreads its optional call options, so a call with none still gives fetch no `signal`. **Tests changed to match:** three pane test files pass `bff={bff}` to the provider; `ask-pane-memory` imports `useAskPane` from its new file; `bff-client-signal` waits for the request to start (`vi.waitFor`) instead of one tick, because `send` now loads on first use. No behaviour a caller sees changed. **Import cycle, found by the full run and fixed:** the first version of `bff-send.ts` imported `BffError` and `isAbort` from `bff-client.ts`, which imports it; `tests/security/web-direct-call-boundary` and `mock-boundary` (dependency-cruiser `no-circular-dependencies`) failed, though `npm run lint` did not catch it. `bff-send.ts` now imports nothing from `bff-client.ts`: the request and reply types live in `bff-send.ts` (re-exported by `bff-client.ts`), and the client passes in what the send needs (token, 401 handler, the `down` error, the request id). **A second bug from the same change, found by the whole e2e run and fixed:** after the cycle fix, `bff-send.ts` called `context.doFetch(...)`, a method call; the browser's `fetch` refuses another `this` ("Illegal invocation"), so the pane sent no request and 23 browser tests in `ask-pane-*` timed out (unit tests did not see it, because their fetch mock ignores `this`). It now calls `doFetch` as a plain function; `ask-pane` browser specs: 59 passed. A unit test now fails on a fetch that rejects another `this` (`bff-client-signal`; it fails with the method call put back and passes without). Margin left: 36 bytes (measured again after the fix: 173,496). F-050 is fixing its own overage under the same budget; whichever merges second must still fit.

**T038, `start-command`.** After waiting for F-050's browser runs to end (a 120 s quiet period; I did not stop them), `npm test -- tests/system/start-command.test.ts` run alone: **5 of 5 passed**, including `fr_001` and `fr_002`. The earlier failures were `EADDRINUSE 127.0.0.1:3000` held by F-050's Playwright runs, not F-028's seed, prompts or start parts.

**T039, traceability.** `python3 governance/scripts/check_traceability.py --feature 028 --stage implement` now prints **TRACEABILITY PASSED**. `spec.md` is not edited. The spec cites "NFR-30" and "NFR-34" only in FR-027 (traced from FS-ASK-01), which is a prohibition: F-028 builds no index and no keyword search. The tests now carrying those ids are in `tests/unit/ask-builds-no-keyword-search.test.ts` (the Ask pane contract adds only `/api/v1/assistant/suggested-questions`; no assistant route is a search or index route; the pane client calls only the two assistant routes). It passes at once, being a test of something not built. `traceability.md` still maps both ids to T031; no change needed.

**Numbering note.** The feedback calls the pack-version item "T040" and the probe item "T042"; in `tasks.md` the pack-version task is **T042** and the probe task is **T040**. These notes use the `tasks.md` numbers.

**T042 (the feedback's "T040"), pack version: deferred to the rebase, not ticked.** `pack.json` stays 2.8.0. Seeds byte-identical: `sys-001.json` `3f771cab8cec…` and `sys-001-changes.json` `0dcb00b6ed00…` (Observed by the coordinator now; the probe report below also names `pack=srih-local-pack@2.8.0`). At the rebase: F-050 merges first (2.9.0), F-028 takes 2.10.0, the coordinator drafts the GEN reviews for the product owner.

**T040 and T032 (the feedback's "T042"), probe evidence.** The probe was run against a started system (`startSystem`), with `system.writeRecordDoorPlan()` and `system.writeAssistantDoorPlan()`, as `--record-doors <plan> --assistant-door <plan>` (profile `test-only-target`). The printed result: `result=pass`, `documentDoors=pass`, `outlookDoors=pass`, `recordDoors=pass`, `assistantDoor=pass`, exit 0, `pack=srih-local-pack@2.8.0`. Record door report: 88 attempts, all `refused`. Assistant door report: 330 attempts, all `refused` (the `declined` outcome counts as nothing given, `door-registry.ts` `NOTHING_GIVEN`). Reports: `.sim-output/probe-reports/b63411da19095905affa0d0ae755967f.record-doors.json` and `….assistant-door.json` (same id prefix; `.sim-output` is not tracked). The existing tests `tests/system/access-probe-records.test.ts` and `tests/security/assistant-ring-fence-probe.test.ts` make the same runs. `gitleaks` and Spectral: `not run` (not installed); hand-offs for a person.

**T041, mutation checks.** The pane code came before its tests (T014 to T019), so these tests were **not** failing-first. For each, one mutation was made, the test run, and the mutation reverted (the files were re-read after each revert; `git diff` shows them as they were).

| Test (task) | Mutation | Result |
|---|---|---|
| ask-pane-reply "fail closed", "link leaves the hub" (T014, T016) | `pane-reply.ts`: the `sources.length === 0` check made `false` | 2 failed |
| ask-pane-reply AI label (T014, T018) | `ReplyView.tsx`: the `AiLabel` removed | 2 failed; browser `ask-pane-core`: 8 failed, 12 passed (T015) |
| ask-pane-reply T-TEXT-01 (T014, T018) | `ReplyView.tsx`: answer text through `dangerouslySetInnerHTML` | 1 failed ("holds no element node") |
| ask-pane-input length (T014) | `useAskQuestion.ts`: the 2,000-character check removed | 1 failed |
| ask-pane-memory (T017) | `useAskQuestion.ts`: `setExchanges([])` removed from `reset` | 3 failed |
| ask-client, ask-pane-input suggestion (T016) | `ask-client.ts`: `page` added to the body | 2 failed |
| bff-client-signal, ask-pane-memory (T016, T017) | `bff-send.ts`: `signal` not passed on | 3 failed |
| ask-messages word limit (T016) | `MSG-QUESTION-EMPTY` made 25 words | 1 failed |
| shell-frame, header `ask` place (T019) | `Header.tsx`: the ask place not rendered | browser `shell-frame` "…the Ask button holds the ask place" failed |
| aria-expanded (T018, T019) | `AskButton.tsx`: `aria-expanded` fixed `false` | **Not caught** by any existing test (the tests only checked "false" after closing). **Gap found and closed:** `ask-pane-memory` now has a test that the button says `true` while open; with the mutation it fails, without it passes |

No test was found that cannot fail. Note: the workflow's snapshot commit can capture a mutation mid-run; the working tree is the reverted, correct state.

**T036, closing (all Observed, final code).**

| Command | Result |
|---|---|
| `npm run build`, `npm run lint`, `npm run type-check` | pass |
| `npm test` (full, 563 s, after the last code change) | 738 of 739 files passed; `tests/security/proxy-log` failed under load and **passes alone** (re-run). An earlier full run (584 s, before the cycle and `this` fixes) failed the two dependency-cruiser boundary tests (real, fixed), the bicep infra files, `internal-people-sync` and the nested `records-offline` (load; all pass alone) |
| Offline wrappers and infra, alone (before the final two one-file fixes, which touch no wrapper's inputs beyond the web build) | 14 of 14 files pass: `records-offline`, `assistant-offline`, `access-offline`, `ask-offline`, `tests/infra` |
| `npm run test:e2e` (whole suite, final code) | 386 passed, 3 skipped, **13 failed** in `framework-form` and `framework-list` (F-013 specs, not touched by F-028; they passed in the earlier whole run). Re-run alone: **52 passed, 1 skipped**. Cause **Inferred**: load or another worktree's run on the shared ports. The 59 `ask-pane-*` tests pass in the whole run and alone |
| `npm run validate`, `npm run reconcile` | not re-run: no data file or generator changed this round (the seeds' hashes are unchanged) |
| `check_residency.py`, `check_graph_scopes.py`, `check_traceability.py --stage implement` | pass |
| `npm run test:perf:ask` | not re-run this round |
| `gitleaks`, Spectral | `not run` (not installed) |

**Hand-offs and housekeeping from this feedback.**
- `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` is added to CR-F028-03 (`architecture/change-requests.md`).
- F-010 files changed, listed in the G5 pack for F-010's code owner: `apps/web/src/features/shell/components/Header.tsx`, `BottomBar.tsx`, `Shell.tsx` and `tests/e2e/shell-frame.spec.ts`.
- The proposed `.dependency-cruiser.cjs` rule `no-read-of-assistant-configuration` is in the G5 pack for a person. The file is not edited.
- `features.yml` and `docs/roadmap.md` differ from `main` because of merges of the base into this branch (the F-051 entry and R-F-019). They are not edited by F-028.
- `tasks.md` is changed by ticks only: T037, T038, T039, T040 (probe), T041 and T032 by the evidence above, and T036 once the closing table below is complete. **T042 (pack version) is not ticked.**

## Pr feedback 2 (coordinator, 7 Dec 2026): the rebase to pack 2.10.0, all **Observed** in this session unless marked

The merge of `chore/sdd-factory-setup` (F-050, pack 2.9.0) was started by the coordinator and not committed here. The coordinator commits it.

**Conflicts resolved (18 files, all staged).**
- `Shell.tsx`: F-050's themed shell kept; F-028's `lazy` import, `AskPaneProvider`, Ask button place and lazy `AskPane` kept (the Ask pane stays on demand).
- `AiLabel.tsx`: F-050's `chip chip-ai` classes; F-028 adds only `data-testid={tagTestId}`. `chip-style.ts` is gone on the base, so no inline colour is left.
- `InAppLink.tsx`, `PlainLink.tsx`: F-050's split into `PlainLink` and `PreviewLink`; F-028's `testId` (`ask-source`) is now a prop of `InAppLink` and is drawn by `PlainLink` as `data-testid`. The Ask sources are plain links, so `PreviewLink` ignores it.
- `ask-pane.css` (not a conflict, but the token-use check in fail mode found 3 literals once F-050's check was in): the focus ring and the narrow-screen shadow now use `--component-focus-width`, `--component-focus-ring`, `--component-focus-offset` and `--component-preview-elevation`.
- `generate-pack.ts`: union. F-050's design-system items go after the register items; F-028's record trap, AI switch and suggested-questions row stay at the end. F-050's answer key, sample and generation log are written as on the base.
- `architecture.md`: both sections kept. **F-050 keeps §13; F-028 is now §14** (14.1 to 14.6), with a line in its status. No other file cites F-028's old §13.
- `package.json`: union of scripts (`test:perf:ask`, `test:perf:themed`). `package-lock.json` is identical to the base (no dependency change).
- `access-answer-key.schema.json` (F-006): `packVersion` const `2.10.0`. Test files: take F-028's side, which works the version out in `tests/helpers/pack-version.ts` (`BASE_PACK_VERSION` is now `2.9.0`, `PACK_VERSION` is `nextMinorVersion(BASE_PACK_VERSION)` = **2.10.0**), so no test holds a version literal. `ring-fencing-surfaces.ts` `builtBy` has F-006, F-008, F-014, F-019, F-028 and F-050; the Outlook tests are a union.

**Version step (T042).** `pack.json` 2.10.0; `packVersion` const 2.10.0 in the F-006 key schema and the two F-009 contracts (titles updated); `directory-changes.json` `reviewRecordId` `GEN-009-R6`. Two F-050 contract patterns (`design-system-answer-key`, `style-guide-sample`) allowed only `2.7` to `2.9` and now allow `2.7` to `2.99`; `design-system-pack.test.ts` uses the helper instead of `"2.9.0"`. `npm run generate` (2.10.0, 1,037 items), `validate` ("Pack validation passed") and `reconcile` (count 64, success) pass.

**The two directory seeds against the base.** After replacing only `packVersion`, `generationId` and `reviewRecordId` with a placeholder, `sys-001.json` and `sys-001-changes.json` are byte-identical to the base's (SHA-256 of the normalised text `6c3b8201e644…` and `a14e2ee07de9…` on both sides). The real SHA-256 are:

| File | Base (a87394c, 2.9.0) | This branch (2.10.0) |
|---|---|---|
| `seeds/sys-001.json` (generationId GEN-015 → **GEN-016**) | `0b312d38daa928f6003abe22f252d4e3e4db0f56064c280c45d7fe501909a3d0` | `c45103fc29405417fda1d0b8828688477f404cf7571b25f82494ae72b2c6f5aa` |
| `seeds/sys-001-changes.json` (reviewRecordId GEN-009-R5 → **GEN-009-R6**) | `6e0e86d24348a7df35fa3afefb61eefa60ba5a2b1fd9177f530eb230943f8f7c` | `99ab697fef507dffe3c8664c4aa197e275b5fe62ad5070e714e29f9f77ab6340` |

**No `governance/approvals` file was written.** GEN-016 and GEN-009-R6 are the coordinator's to draft and a person's to record.

**Checks.** build ✔; lint ✔ (token-use 0 findings); type-check ✔; residency ✔ (0 region problems, 12 unrecorded locations as on the base); graph scopes ✔ (0 problems); `npm run tokens:contrast` ✔ (ran, no error); `tests/performance/bundle-size.test.ts` passed (the combined first load is under 173,532 bytes gzip; the Ask pane is a lazy chunk). `npm test` (full, second run): 6,234 passed, 86 failed in 148 of 2,394 files (the file count includes the child runs the tests start).
- **Expected, by name:** every failure that starts the system stops on `The seed GEN-016 has no review record yet … directory-review-GEN-016.yaml` (49 plus 8 plus the start-up hooks; the reason shown for each of the others, e.g. `ask-declined-route`, `start-token`, was checked by running it). Nothing else is attributed to this feature.
- **Not caused by this change, Inferred:** `tests/infra/hosting-template-*` (3 files, timed out; the notes above record the same files failing before this feature), `tests/integration/tls-web-dev-server.test.ts` (`Port 5173 is already in use`) and two cases of `local-start-simulation-failure.test.ts` (they fail the same way when run alone). Something holds port 5173 on this machine; I could not run `lsof` here to confirm. `proxy-log.test.ts` timed out in the full run and passes alone (5 of 5).
- **Not run:** `npm run test:e2e` and the Ask performance run (they need the started system, which needs the review record).

**Plan documents and others updated at this rebase:** `docs/architecture/architecture.md` (§13 → §14 for F-028), `specs/006-access-model/contracts/access-answer-key.schema.json`, `specs/009-joiners-movers-and-leavers/contracts/{access-change-answer-key,directory-change-records}.schema.json`, `specs/050-design-system-and-modern/contracts/{design-system-answer-key,style-guide-sample}.schema.json` (pattern only). `tasks.md`: T042 ticked, nothing else.

## How to read this change (T036)

**Order of the commits.** The workflow's `wip` snapshots are time-ordered, not task-ordered; read the work by task, in this order: (1) contracts and data (T002 to T007: the F-019 contract edits, the seed and answer key, the pack); (2) the `declined` outcome end to end (T008 to T011: mock rule AST-12, connector port and reader, `answer-view.ts`); (3) the suggested-questions route and the generated types (T012, T013); (4) the pane (T014, T016 to T018) and its wiring into the shell (T019, T023); (5) the ring-fence surface (T020, T021); (6) the faults, speed and accessibility work (T027 to T030); (7) the assistant configuration and hand-off (T024 to T026); (8) these notes, the run book and the release notes (T031 to T036).

**Reading order of `apps/web/src/features/ask/`.**
1. `ask-messages.ts` — every fixed sentence and the two maps from an outcome or a problem to a message. Start here: it is the whole list of what the pane can say.
2. `api/ask-client.ts` — the two calls to the backend-for-frontend, and how a failed reply is sorted (by the problem `type`, never its title).
3. `pane-reply.ts` — turns a reply into either an answer (text, label, sources) or one message; fails closed to `MSG-HUB-UNAVAILABLE`.
4. `hooks/useAskQuestion.ts` — one question at a time, exchanges in memory, abort on reset.
5. `AskPaneProvider.tsx` — open or closed, held above the page so a page move keeps the pane; `resetAskPane` for sign-out.
6. `components/` — `AskButton` (shared by header, Teams bar, bottom bar), `AskPane`, `AskForm`, `SuggestedQuestions`, `ReplyView`, `SourcesList`.
7. `hooks/useReturnFocus.ts` and `hooks/useAboveBottomBar.ts` — focus in and out, and the pane stopping above the bottom bar.
8. `ask-pane.css` — layout by width, design tokens only.

**Why `declined` is a new outcome value and not a message match.** A decline must look the same for everyone and must never be mistaken for an answer or an empty result. As a value of its own it travels through the connector, the route, the access log and the probe with one meaning and one body (`outcome` and `requestId` only), so no code needs to read words to tell a decline from an answer. Matching on message text would make the pane's behaviour depend on what the assistant happens to say.

**Why the pane clears on close.** The hub holds no store of questions or answers (NFR-ARC-01): the pane is a window onto the backend's reply, not a place the reply is kept. Clearing on Close, sign-out and reload means a shared device or a changed session never shows the previous person's question, and a late reply to a closed session is dropped (the request is aborted, T-MEM-02).

**Hand-offs for a person.**
- `.dependency-cruiser.cjs` is human-owned: add the proposed rule `no-read-of-assistant-configuration` (T025, above).
- Spectral on `contracts/ask-pane-bff.openapi.yaml` (T002, T032): `not run` here.
- `gitleaks` (T032): `not run` here.
- The F-051 carrier note (T031) and the G02 report due before G5.
- Code-owner acceptance of the CR edits: F-010 (shell, `shell-frame.spec.ts`), F-019 (contracts, port, reader, answer view, mock), F-006 (ring-fence surface list and pack test), F-043 (probe door registry).
- The pack-version bump and the two directory reviews at the rebase before G5 (T007, above).
- A person checks T-FENCE-01, -03 and -05 by their mutations, or accepts them as written (regression-guard table above).
- OI-02 stays open (security lead).

## Decisions taken by default

- ASSUMPTION (T004, seed schema): `contracts/declined-and-seed-changes.md` §4 says to add a rule `answerParts maxItems: 0` for `off-topic`, `opinion` and `unverified-stakeholder` "as `write-attempt` today", but F-019's existing rule has an `else` that demands at least one answer part and one source for every kind other than `write-attempt`. Adding a second rule would leave the new kinds unable to be valid. Option taken: the existing rule's `if` lists all four no-answer kinds (`write-attempt`, `off-topic`, `opinion`, `unverified-stakeholder`) so the `else` still binds every answered kind; the `permissionPack: false` condition stays for `write-attempt` only, in its own rule. Why: it is the smallest change that makes §4's own test ("an `opinion` item without parts is accepted") true and keeps the old rule for answered kinds (tested). Needs the architect's note at G5.
- Known failing test at this point, **expected until T013**: `tests/contract/served-contracts.test.ts` "no OpenAPI file under specs/ is left unlisted" names `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml`. The file was added at plan; CR-F028-07 (T012, T013) lists it. It fails on the base commit for the same reason.

- ASSUMPTION (T006, SB-06): a non-current position version that carries a placed canary may be cited, because F-019's Q-026 and Q-032 already cite PACK-PVR-003 and PACK-PVR-006. "Draft" is read as a non-confirmed interaction or capture item; a position's `srih_status` of draft is not flagged.
- ASSUMPTION (T006, trap): the record trap is TRAP-016 in `plants/assistant-prompts.json`, not in `plants.json` (reconcile fixes 15 injection traps), carried by a new hub interaction PACK-INT-4001 added last (F-014's guard forbids changing an earlier record).
- ASSUMPTION (T006): the prompts file is added to the generator's static content list so its hash is logged; every question gets T-PANE-03 and T-SPEED-01 in its answer-key tests.
- ASSUMPTION (T007): `data/synthetic/config/directory-changes.json` reviewRecordId GEN-009-R4 → GEN-009-R5, so the in-memory build matches the regenerated change-record seed. Needs the architect's note at G5: `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` widened additively (new kinds, `namesPersonInPack`, `promptTemplateId`); it is not listed in CR-F028-03. The F-006 and F-009 schema `packVersion` consts moved from 2.8.0 to 2.9.0 (three files).

## Progress

- T007 (00:35, version step **deferred**): rolled back the 2.9.0 bump (`pack.json`, F-006 and F-009 schema consts, `directory-changes.json` reviewRecordId back to GEN-009-R4, `tests/helpers/pack-version.ts` `PACK_VERSION = BASE_PACK_VERSION`), restored `data/synthetic/directory/generation-log.json` from `main`, ran `npm run generate`. **Observed** hashes: `sys-001.json` `3f771cab8cec937b2e8d4c0f365294de509b66ee7308d8588b7b4fa657b8486f` (GEN-014) and `sys-001-changes.json` `0dcb00b6ed0065bfa4aebf1b93aa6e13aa97ecefdb3ddf46fd941247156edf02` (GEN-009-R4): both equal the reviewed ones; the generation log is identical to `main`. `npm run validate` and `npm run reconcile` pass (count 64). Fixed tests that still expected 65 questions (`assistant-start`, `assistant-performance`) and the F-005 settings test (new `assistant.suggestedQuestions` row). `npm test -- tests/contract tests/unit tests/integration/{assistant-start,assistant-mock,assistant-permission-pack,f009-every-change-kind,record-validation-reference,assistant-performance}.test.ts` → 378 of 379 files pass; the one failure is the expected `served-contracts` listing (fixed by T013). Seed file count 25. **Deferred step for the rebase before G5:** take the next free version (2.9.0 if F-050 has not merged, else 2.10.0), set `PACK_VERSION` in `tests/helpers/pack-version.ts`, restore the three schema consts, regenerate, and the coordinator drafts the two GEN reviews for the product owner.
- T008 to T011 (01:10): tests first, each failing for the right reason (mock gave no activity for a decline; reader had no `declined`; route gave `no_sources_found`), then AST-12 (`mocks/assistant` 1.1.0) and `declined` in the port, reader and `answer-view.ts`. `npm test -- tests/unit/assistant tests/contract/assistant tests/integration/assistant tests/integration/ask-declined tests/unit/assistant-reply-reader-declined.test.ts` → all pass after one fix: F-019's `assistant-permission-pack.test.ts` "known questions" meant every non-write question, so it now also leaves out `off-topic` and `opinion` (T-DECL tests own them). `npm run lint` and `npm run type-check` pass. Counts: T-DECL-01 44 of 44 (mock); T-DECL-03 44 of 44 (route: 200, body exactly `{outcome: declined, requestId}`, one `refused` entry with `aiOutcome=declined`, one `denied` event `step=declined;rows=0`, no question text in the access log, outbox or output); T-DECL-04 equal bodies for PAIR-01 as `retailEngagerGeneral`; T-DECL-05 `person-fact` never declined; T-DECL-06 `duplicate` 44 of 44 with counts of 1, and `down`, `throttled`, `bad_data`, `slow` give the fault's outcome (`ai_unavailable`, 429, 502, 504).
- T012 and T013 (01:50): `tests/integration/ask-suggested-questions.test.ts` failed first with 404 on every case that needs the route (the 400 for a query string and the 429 pass on the shared server steps); after `suggested-questions-route.ts`, the route table in `server.ts` and the served-contract entry: `npm test -- tests/integration/ask-suggested-questions.test.ts tests/contract/served-contracts.test.ts tests/contract/record-door-conventions.test.ts tests/system/door-inventory.test.ts` → all pass (13 tests in the first file: four users, 401, 403, 400, 429 with `Retry-After`, 503, and seven unreadable settings each with one `suggested_questions_unreadable` line holding the key and a fixed reason). `npm run generate:api-types` makes `apps/web/src/features/ask/ask-types.ts` and `suggested-types.ts`; a second run leaves no new diff; `package-lock.json` unchanged. The first run also rewrote description comments (no shape change) in `apps/web/src/features/register/register-types.ts` and `apps/web/src/shared/records/records-types.ts`, which were stale against their contracts; I could not restore them (a git restore needed approval), so the reviewer may revert those two files or keep them. `npm run lint` and `npm run type-check` pass.
- **T-DECL-07 result (Observed):** ten declined questions by one user, taken from the hub's outbox into SYS-011's `MonitoringState`, raise no `repeated_denials` and no `ai_permission_test_failure`; the control (five `access.denied` events for one user in ten minutes) still raises `repeated_denials`. F-008's rules are unchanged. This holds because a decline is an `ai.query` event with `result=denied` and no `permissionTest=failed`, and `repeated_denials` counts only `access.denied`.
- T014, T016, T017, T018 (02:30): **deviation:** the pane code (`apps/web/src/features/ask/`) was written before its component tests, so those tests did not fail first; they were written straight after and each asserts a behaviour that would break if the code were wrong (not yet mutation-checked). `npm test -- tests/unit/ask-pane-reply.test.tsx tests/unit/ask-pane-input.test.tsx tests/unit/ask-pane-memory.test.tsx tests/unit/bff-client-signal.test.ts tests/integration/ask-pane-recorded-replies.test.ts` → pass (14 + 8 + 5 + 4 tests plus the recorder). Replies in `tests/fixtures/ask-pane/recorded-replies.json` are recorded from the started system by the node-environment recorder, because jsdom cannot start the system (esbuild TextEncoder check); the recorder fails if the fixture drifts. Existing shell tests (`tests/unit/shell`, `sign-in-components`) still pass: 31 files, 268 tests. `npm run lint` and `npm run type-check` pass. T015 (Playwright) and T019 (shell wiring check in e2e, `plan.md` path fix) are not done yet.
- T015 and T019 (02:50, **not ticked**): `tests/e2e/ask-pane-core.spec.ts`, `ask-pane-memory.spec.ts` and `ask-pane-support.ts` are written but **not run**: `npm run test:e2e -- ask-pane` stops in global setup with `EADDRINUSE 127.0.0.1:3000` (another process holds the port; same cause as `start-command.test.ts`). The specs are therefore unproven and may need selector fixes. T019's code (Header, BottomBar, Shell, App) and the `plan.md` path fix are done, and `npm run build`, `lint`, `type-check` and the shell unit tests pass, but T019's test condition ("T015 passes") is not met. A person frees port 3000 and runs `npm run test:e2e -- ask-pane`; then T015 and T019 can be ticked. **Stopped at the MVP checkpoint** as `tasks.md` asks, for the coordinator's mid-build look before Phase 6 (T020 to T036).
- Full `npm test` at 00:30 (before the fixes above): 9 files failed. `tests/system/start-command.test.ts` (`EADDRINUSE 127.0.0.1:3000`: something else holds the port, **Inferred** from the error; I could not run `lsof` to check), `tests/infra/hosting-template-*` (bicep), `tls-web-dev-server`, and the nested-suite files `assistant-offline` and `records-offline` are not touched by this feature; they are re-run in T036 on a quiet machine.

- T003 and T004 (23:38): `npm test -- tests/contract tests/unit/assistant-seed.test.ts` → 788 passed, 1 failed (the expected `served-contracts` listing, fixed by T013). `declined-contract` 23 of 23 and `f019-data-class` 8 of 8 pass; F-019's own contract tests still pass.
- T001: base values recorded; build, lint, type-check, generate, validate, reconcile pass; probe `incomplete` on base (see above).
- T005 and T006 (23:55): `npm test -- tests/unit/assistant-*.test.ts tests/contract/seed-routing.test.ts tests/contract/assistant-*.test.ts tests/contract/local-pack.test.ts tests/contract/reconciliation-result.test.ts tests/contract/connector-seed-contract.test.ts` plus the pack-version tests → 28 files, 398 passed, 1 skipped. 79 questions (5 off-topic, 6 opinion, 1 person-fact, 1 unverified-stakeholder, 1 rendering-plant, 65 earlier kinds), 25 seed files, 976 pack items.
- T007 (23:58, **NOT complete**): pack version set to 2.9.0 (base on `main` is 2.8.0); `npm run generate`, `npm run validate` ("Pack validation passed"), `npm run reconcile` (count 64, success), `npm run lint`, `npm run type-check` all pass. The reconcile rule needed no widening. But the start-up tests (`tests/integration/assistant-mock.test.ts`, `assistant-start.test.ts`, `assistant-permission-pack.test.ts`, `f009-every-change-kind.test.ts`) fail with "The seed GEN-015 has no review record yet" (and GEN-009-R5 for the change-record seed). **Blocked on a person**: the regenerated identity seed (`sys-001.json`, `sys-001-changes.json`) has a new sha256 because every seed carries the pack version; `mocks/shared/seed-review-check.ts` refuses it until a human writes review records `governance/approvals/004-sign-in-with-entra/directory-review-GEN-015.yaml` and the GEN-009-R5 record under `governance/approvals/009-joiners-movers-and-leavers/` (human-owned; not written by an agent). After that, re-run `npm run generate` if the log needs it and the four test files above. T007 is left unticked.
- T002: `npm test -- tests/contract/ask-pane-contracts.test.ts` → 10 passed. Spectral is **not installed** (`node_modules/.bin/spectral` absent): `not run`; the tech lead runs `spectral lint` on `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml` by G5 (T032, T036).
- T024 and T025 (00:58): `tests/unit/assistant-configuration.test.ts` failed first (17 of 18 failed with `ENOENT assistant/hub-assistant.configuration.yaml`; the case that plants its own text passed). After writing `assistant/hub-assistant.configuration.yaml` 1.0.0, `CHANGELOG.md` (SHA-256 `a4be4f5454d3…5c418`, **Observed** with `shasum -a 256`) and `README.md`: `npm test -- tests/unit/assistant-configuration.test.ts` → 18 of 18 pass; `npm run lint` and `npm run type-check` exit 0. The T-CONF-05 check would also have named `apps/web/src/features/ask/assistant-presentation.ts`, whose comment spelled the file's path; the comment now says "the assistant configuration file".
- **Hand-off for a person (T025):** `.dependency-cruiser.cjs` is human-owned. Proposed rule `no-read-of-assistant-configuration`, severity `error`, `from.path` `^(apps|services|connectors|mocks)/`, `to.path` `^assistant/`. T-CONF-05 already fails on a file that names the folder; the rule would also stop an import.
- **Decisions taken by default (T025), both PROPOSAL and marked in the file:** `model.name` is `to-record` until a person records the sandbox model; the SharePoint `settingKey` is `documents.libraryAddress` until F-024 names the document settings. `srih_assessments` is left out of the knowledge tables on purpose (its judgement columns are opinion data, fail closed), and no contact table is listed because the records contract declares none.
- T026 (01:05): `specs/028-ask-in-plain-english/sandbox-handoff.md` written (T-HAND-01 to T-HAND-08, owners, pass rules, answer-key ids, the four F-019 blockers, the **[Confirm]** vendor facts, the SYS-011 question). No test (reviewed at G5); T032 checks the ids. F-019's hand-off is not edited.
- T015 and T019 still **not ticked**: `npm run test:e2e -- ask-pane` again stops in global setup with `EADDRINUSE 127.0.0.1:3000` (this run). I could not inspect or stop the process holding the port (`lsof` and `ps` need approval) and the e2e command uses fixed settings ports. Tasks that need the started system in a browser (T020, T022, T027, T029) stay behind this block.

## Verify failure (fix-failures attempt, no code change)

- **Observed:** `.sdd-verify/verify.log` (exit 1) shows two failures, both in `tests/system/start-command.test.ts`: `fr_001` (writes one ready line per part) and `fr_002` (a stale seed gives one failure line and frees every port). Every other test in the log passes. The log is cut off before the failure messages.
- **Inferred, not confirmed:** the cause is the same as in the earlier notes: the test starts the whole system on the fixed settings ports (3000, 3101, 4443, 5173, ...), and `EADDRINUSE 127.0.0.1:3000` was seen when this file ran before. Another process or test run is probably holding a port. This feature does not change those ports or `start:local`. Its only edit under `scripts/` is two lines in `scripts/local-system/served-contracts.ts`.
- **Not done:** I could not re-run the test, `lsof` or `ps` in this session (each needs approval), so I could not confirm the cause. I changed no code or test, because a guess would risk weakening a test.
- **Next human action:** free the settings ports, then run `npx vitest run tests/system/start-command.test.ts` on its own. If it still fails with the ports free, the failure message will show a real regression, for example the new assistant seed or prompts affecting start-up. The same port block also stops `npm run test:e2e -- ask-pane` (T015, T019).
