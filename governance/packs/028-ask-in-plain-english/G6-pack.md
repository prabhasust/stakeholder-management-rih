Needs input

# G6 pack — 028-ask-in-plain-english — prepared by the converge agent (B09)

Outcome: **tasks_appended**. Six tasks (T037 to T042, Phase 12: Convergence) were added to `tasks.md`. No other file besides `uat.md` and this pack was written. Nothing was run to change code.

## Gate check
G4 check failed only on G3 STALE for `plan.md` and `quickstart.md`. Both are plan documents the approved tasks told the implementer to edit (T001, T019, T035). Expected; a person re-approves them at the code gate. I could not confirm the G5 PRs are merged (`gh` needs approval here): **not run**.

## Classification (met / partial / missing / extra)
| Area | Status | Evidence (mode: simulated mocks unless stated) |
|---|---|---|
| Pane, replies, declined outcome, suggested questions, configuration, AI-off handling, accessibility (FR-001 to FR-023 as built in T008 to T031, T033 to T035) | met | Observed in implementation-notes: `npm test` areas pass, full e2e 399 passed, `test:perf:ask` 79 of 79 |
| NFR first-load bundle | partial | Observed: 175,574 against 173,532 bytes (T037) |
| Start-up system test | partial | `start-command` failed with EADDRINUSE; cause Inferred (T038) |
| NFR-030, NFR-034 traceability | partial | `check_traceability.py` fails (T039) |
| Probe, gitleaks, Spectral | partial / not run | probe `incomplete`; the other two not installed (T040) |
| Tests-first for pane tests | partial | written after the code, not mutation-checked (T041) |
| Pack version 2.9.0 | missing | `pack.json` still 2.8.0; blocked on two directory review records (T042) |
| Extra | none found | |

I re-ran in this session (**Observed**): `check_residency.py` passed (0 region problems), `check_graph_scopes.py` passed, `check_traceability.py` failed on NFR-030 and NFR-034. Build, test, lint and type-check were **not re-run** here; their results are the implementer's notes.

## What a person must still run in sandbox (NFR-INT-11)
Access rules, AI behaviour and report security are proven only against real services. Mocks give early warning only. See `sandbox-handoff.md` (T-HAND-01 to T-HAND-08). Also: gitleaks, Spectral, `.dependency-cruiser.cjs` rule `no-read-of-assistant-configuration`, OI-02 (security lead), F-051 carrier note and G02 report, F-010 code-owner decision on the bundle budget, UAT in `uat.md`.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/028-ask-in-plain-english/tasks.md | as appended | not computed |
| specs/028-ask-in-plain-english/implementation-notes.md | working | not computed |
