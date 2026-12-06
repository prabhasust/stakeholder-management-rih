# G5 pack — 028-ask-in-plain-english — prepared by agent for human review

**Ready for review**, with one step deliberately open: **T042 (pack version) is deferred to the rebase** by the coordinator's ruling and is not ticked. Everything is in simulated mode. **Refreshed after pr feedback 1** (7 Dec 2026); it replaces the earlier state. The detail is in `specs/028-ask-in-plain-english/implementation-notes.md`, section "Pr feedback 1".

Evidence is **Observed** (run in this session) unless marked.

## 1. Feedback items and outcome

| Item | Outcome |
|---|---|
| T037 bundle budget | **Closed.** Budget not raised (173,532). Before this round 173,716 (184 over; 175,574 in the earlier notes); **after 173,496 (36 under)**. The `send` code, the Ask client and the pane load on demand; the first load holds the button and a small provider |
| T038 `start-command` | **Closed.** Run alone with the ports free: 5 of 5 pass. The earlier failures were `EADDRINUSE` on 3000 from F-050's browser runs, not F-028 |
| T039 traceability | **Closed.** `check_traceability.py --feature 028 --stage implement`: TRACEABILITY PASSED. `spec.md` not edited. NFR-30 and NFR-34 (the spec's ids, in FR-027) are tagged in `tests/unit/ask-builds-no-keyword-search.test.ts` |
| Pack version (feedback "T040"; **T042** in `tasks.md`) | **Deferred to the rebase, not ticked.** Pack stays 2.8.0; seeds `sys-001` `3f771cab8cec…` and `sys-001-changes` `0dcb00b6ed00…` unchanged. F-050 merges first (2.9.0), F-028 takes 2.10.0, the coordinator drafts the GEN reviews |
| Probe evidence (feedback "T042"; **T040** and T032 in `tasks.md`) | **Closed.** Started system, both plans: `result=pass documentDoors=pass outlookDoors=pass recordDoors=pass assistantDoor=pass`, exit 0. Record doors 88 attempts, assistant door 330 attempts, all `refused` (`declined` counts as nothing given). Reports: `.sim-output/probe-reports/b63411da19095905affa0d0ae755967f.record-doors.json` and `.assistant-door.json` |
| T041 mutation checks | **Closed.** Ten mutations over the pane tests (T014 to T019), each made a test fail and was reverted; table in the notes. The tests were written after the code and are **not** failing-first. One real gap found and closed: nothing asserted `aria-expanded` is true while open; a test now does |
| T036 closing | See section 2 |
| CR-F028-03 | `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` added to the row in `architecture/change-requests.md` |
| One "How to read this change" | Done (the earlier placeholder heading is now "Where this run stands") |
| `features.yml`, `docs/roadmap.md` | Differ from `main` because of base merges (the F-051 entry and R-F-019). Not edited by F-028 |

## 2. Checks run in this session

| Check | Result |
|---|---|
| `npm run build` | ✔ pass |
| `npm run lint` | ✔ pass |
| `npm run type-check` | ✔ pass |
| `npm test` (full, 563 s, final code) | 738 of 739 files passed; `proxy-log` failed under load and passes alone. The first full run (before two fixes) had found two real defects of mine, both fixed: an import cycle between `bff-client.ts` and the new `bff-send.ts` (dependency-cruiser tests `web-direct-call-boundary`, `mock-boundary`), and a `fetch` called with the wrong `this` that stopped the pane sending (23 browser tests; a unit test now covers it) |
| Offline wrappers and infra, alone | ✔ 14 of 14 files pass: `records-offline`, `assistant-offline`, `access-offline`, `ask-offline`, `tests/infra` (518 s) |
| `npm run test:e2e` (whole suite, final code) | 386 passed, 3 skipped, **13 failed** in F-013's `framework-form` and `framework-list`; re-run alone 52 passed, 1 skipped (cause **Inferred**: load or another worktree's run on the shared ports). All 59 `ask-pane-*` tests pass |
| `check_residency.py` | ✔ 0 region problems, 12 unrecorded locations (not touched by F-028) |
| `check_graph_scopes.py` | ✔ 0 problems |
| `check_traceability.py --feature 028 --stage implement` | ✔ PASSED |
| `gitleaks` | **not run**: not installed |
| Spectral on `ask-pane-bff.openapi.yaml` | **not run**: not installed |

## 3. For F-010's code owner (files F-028 changed in F-010's shell)

- `apps/web/src/features/shell/components/Header.tsx` — the `ask` place (and the Teams bar) hold the Ask button when a pane exists.
- `apps/web/src/features/shell/components/BottomBar.tsx` — the same, in the phone-width bar.
- `apps/web/src/features/shell/components/Shell.tsx` — wraps the frame in the pane's provider, loads the pane with `React.lazy`, and empties the pane on sign-out.
- `tests/e2e/shell-frame.spec.ts` — the "no search, Ask, capture count or notification control exists yet" test now says the header's `ask` place holds `header-ask`; the other places are still reserved and empty.
- Also shared client: `apps/web/src/shared/api/bff-client.ts` (optional `signal`, `send`), new `bff-send.ts`.
- The bundle budget (173,532) is unchanged; the margin is 36 bytes, so F-050 and F-028 together must still fit whichever merges second.

## 4. Proposed rule for `.dependency-cruiser.cjs` (human-owned; not edited)

```js
{
  name: "no-read-of-assistant-configuration",
  comment: "The assistant's configuration folder is read by a person and the assistant platform, never by product code.",
  severity: "error",
  from: { path: "^(apps|services|connectors|mocks)/" },
  to: { path: "^assistant/" },
},
```

Test T-CONF-05 already fails on a file that names the folder; the rule would also stop an import.

## 5. Plan documents changed by tasks (stale approvals to re-approve at G5)

G3: `plan.md` (T001, T019), `quickstart.md` (T035), `architecture/change-requests.md` (CR-F028-03 row, this round). G4: `tasks.md` (ticks only).

## 6. Decisions and hand-offs for a person

1. Re-approve the plan documents above; code-owner acceptance of the CR edits (F-010, F-019, F-006, F-043).
2. Pack version at the rebase (2.10.0 after F-050's 2.9.0) and the GEN reviews: coordinator.
3. `.dependency-cruiser.cjs` rule (section 4), Spectral and `gitleaks`.
4. The F-051 carrier note and the G02 report; OI-02 (security lead); sandbox hand-off T-HAND-01 to 08 (`sandbox-handoff.md`). Mocks are early warning only; access rules, AI behaviour and report security are proven only against real services (NFR-INT-11).
5. Pane tests T014 to T019 were written after their code (mutation-checked, not failing-first).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/028-ask-in-plain-english/tasks.md` | G4, ticks only | not computed |
| `specs/028-ask-in-plain-english/implementation-notes.md` | after pr feedback 1 | not computed |
| `specs/028-ask-in-plain-english/review/pr-feedback-1.md` | coordinator, 7 Dec 2026 | not computed |
