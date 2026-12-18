# Independent review: pr gate

Pass: 1

Blocking findings: 1

Scope: code on `sdd/F-039` against `chore/sdd-factory-setup` (the local base; there is no local `main`), checked against E06 and the Implement list in `prompts/author-self-check.md`. Gates G0 to G3 pass (Observed: `check_gate.py --gate G3` printed GATE CHECK PASSED). I did not run the G5 check, as the prompt says. I could not create a base worktree (permission refused), so I could not run any test on the base.

## Stale approvals to list for the approver (first item)
- G4 is STALE (Observed: `check_gate.py --gate G4`): `tasks.md` changed after approval. The change is ticks plus two lines of new text, T066 and T067 and a new "Phase 11" heading. That goes beyond ticking boxes (AGENTS.md says the implementer may only tick). The person re-approves G4 here.
- G3 passes now. The plan documents the tasks told the implementer to update are listed in `implementation-notes.md` "Plan documents updated", and F-004's `identity-mock.openapi.yaml` (1.1.0 to 1.2.0) is re-approved at this gate, as T064 says.

## Blocking
- `specs/039-dynamics-365-power-apps/tasks.md` T063, T066 and T067 are unticked, and the full suite is red. Fix: a person decides, or the implementer shows, whether the failures below exist on the base.
  - **Observed** (I re-ran the two files alone): `tests/system/relationship-budgets.test.ts` fails 3 tests. `listNeedsAttention` makes 94 store calls against a budget of 62, for both the Home row and the full list. The holder register-list test times out at 5,000 ms. `tests/system/document-store-calls.test.ts` fails 1 test: the role filter makes 34 calls against 25.
  - The cause is unproven. `implementation-notes.md` says the base was never run, so these may be regressions from F-039. Most of what F-039 changed on the request path is `services/bff/src/server.ts` (a caller-application check on every `/api` route) and `tests/helpers/started-system.ts` (+105 lines, three more mocks). The seeds changed only in `packVersion` for the 22 others. I did not find the cause.
  - A red full suite on earlier features' budgets is not something a person can approve without knowing which side it belongs to. Open T067 says exactly this. If the base passes, the cause is F-039's and must be fixed in F-039 code. If the base fails, record that as Observed and the person decides. Do not raise a budget inside this feature.
  - T063's other checks: build, lint, type-check, `check_residency.py`, `check_graph_scopes.py` and `check_traceability.py` are recorded as passing in the notes. **I did not re-run those**, so for me they are Inferred. The secret scan (gitleaks) is `not run`; a person runs it before G5.

## Worth fixing
- `tests/contract/f039-seed-routing.test.ts` "gives byte-identical seeds from two builds": **Observed** to time out at 5,000 ms (it took 9,962 ms) when I ran the file alone. It passes in the notes' slower runs only because they raised `--testTimeout`. Fix: give that test an explicit timeout, as `relationship-budgets` does with `60_000`. The same 5,000 ms default also kills the holder register-list test above.
- `implementation-notes.md` "Final round", "Continuation round", "Last round" and "Fix-failures round" repeat the same unresolved finding four times, and the first of them says the pack raise caused it, while a later one says the diff does not support that. Fix: collapse them into one current statement so the approver does not read superseded claims.
- `tasks.md` is changed by more than ticks (see the stale-approval item). Fix: move T066 and T067's text to `implementation-notes.md`, or accept it explicitly at this gate.
- `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are rewritten by test runs and are modified in the working tree. Fix: `git checkout` them so the pull request carries no run noise.
- `services/bff/src/server.ts`: `const APP_ACTIONS_BASE` sits between import statements (RD readability). Move it below the imports.
- `data/synthetic/config/directory-changes.json` `reviewRecordId` `GEN-009-R24` to `GEN-009-R25` is a one-line change to make F-009's test agree with the committed seeds. It is correct and matches the human-written record; just note it in the pack.
- T062 is ticked on 268 tests of the `f039` filter plus the named files. Under WVR-E2E-01 the full `npm test` is the once-per-feature run at the G5 round, and it did not pass, so the G5 pack cannot cite it.

## Checked and found sound
- Seed sizes (the required output-count check): `sys-015`, `sys-019` and `sys-024` hold the kinds `dynamics-account`/`dynamics-contact`, `portal-submission` and `power-app-call` (**Observed** counts by kind: 11 accounts and 40 contacts, 31 submissions, 21 calls; the fault fixtures account for the +1 on each of the three). `tests/unit/f039-seed-items.test.ts` asserts exactly 10/40/2, 20/2 and 30/2 against the specification, and it passed when I ran it with the answer-key test (37 of 38 tests in the three files passed; the 1 failure is the timeout above).
- Pack version: `packVersion` 2.32.0 in all 25 seeds I sampled by diff stat; the 22 other seeds change only in that one line.
- No connector can be `live`: `connectors/dynamics-365/index.ts` refuses live with `live_refused`, and tests T-MODE-01 exist for all three connectors.
- Caller rule (`server.ts`): one central check on every `/api` route; an empty or mistyped client list refuses.
- No package was added, no human-owned file under `governance/` was written by the run (the review records and approvals differ from the base only because a person wrote them), and `AGENTS.md` and `CLAUDE.md` are untouched.
- A "How to read this change" section exists in `implementation-notes.md` (line 107).
- No real data observed in the seed or fixtures I opened; I did not scan every fixture for secrets (the secret scan is the person's).

## Assumed defaults for the approver
None found in the code; OI-01 stays open and the build is fail-closed by DEC-F039-F042-FAIL-CLOSED, which the manifest settles.
