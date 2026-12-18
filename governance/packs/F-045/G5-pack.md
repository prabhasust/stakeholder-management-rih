# G5 pack: F-045 Policy and consultation watch

**Needs input.** Behaviour is built and proved in simulation; the whole-system proofs, the full test run and the scans wait for a person.

## What changed
Policy watch list and item screens, suggestions (accept, reject, link, unlink), receipt recording and refresh, the watch read job with failure handling and read health, the approved-source rule, the start path, docs. Read `specs/045-policy-and-consultation-watch/implementation-notes.md` ("How to read this change", "Security close", "Plan documents updated").

## Evidence (Observed, this session)
- Build ✔, lint ✔, type-check ✔ except two errors that predate this feature.
- Policy-watch test set: 59 of 60 files pass (1169 tests). Failing: `store-budgets.test.ts` (T-SPEED-02, T-SPEED-05), the known T058 budget CONFLICT (list makes 14 requests, budget 10).
- `check_residency.py` ✔, `check_graph_scopes.py` ✔.
- Full `npx vitest run`: **not completed** (still running when the session's time limit hit); T108 is therefore unticked.
- Security scan, secret scan, Spectral: **not run** (no command; a person's, T113).

## Needs a person
GEN-035 identity review record (blocks T035, T094 to T102, T104 and every whole-system start); the budget ruling (T058); the "n/a" residency rule, F-010 schema 19 to 20, five SafeLogger fields, no `access.denied` for a source refusal; `policyWatch.*` seed rows. See `sandbox-handoff.md`.

## Sources used
| Path | Version | Hash |
|---|---|---|
| specs/045-policy-and-consultation-watch/tasks.md | as in branch | not computed |
