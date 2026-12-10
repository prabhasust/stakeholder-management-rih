# Independent review: pr gate

Pass: 1

Blocking findings: 3

Gate check (read fresh): G3 STALE for `plan.md`, `data-model.md`, `quickstart.md` (T073 told the implementer to update them; listed in implementation-notes "Plan documents updated"; a person re-approves). G4 STALE for `tasks.md` (ticks plus the appended Phase 13 tasks T077, T078; a person re-approves). Not findings in themselves.

## Blocking
- `specs/037-public-feeds-and-consultation/tasks.md` T077 (open, HIGH) and `tests/unit/public-sources-limits.test.ts` T-RATE-01 (FR-012, NFR-INT-03): the G6 pack records both T-RATE-01 cases failing when the file runs alone (12 arrivals for 11 reads; 30-success count missed). I ran the file three times in this session (alone, and with the http-client and faults-availability files) and it passed each time (7 and 26 tests). So the limiter or its fake-clock test is intermittent and the cause was never found; the task is unticked and FR-012 is marked "Partial" by the feature's own pack. A request sent twice by `connectors/public-sources/http-client.ts` `readFromSource` would break the 10-a-second limit. Fix: do T077 (find whether a try is sent twice or the fake clock races real sockets in `tests/helpers/fake-clock.ts`), run the file repeatedly, tick T077, and record the cause in implementation-notes.
- `tests/contract/local-pack.test.ts` "FR-007 the Local pack contract passes contracts/local-pack.schema.json": **Observed failing** in this session (1 failed, 5 passed). Items 2741 onward have a `kind` not allowed and a `permittedViewers[0]` shape not allowed, because this feature added the kinds `directory-change`, `policy-item`, `consultation`, `submission` and the two service personas to the pack. The F-048 contract (`specs/048-local-data-pack-at/contracts/local-pack.schema.json`) is not updated, so a test that passed before this branch now fails because of it. Fix: raise the G3 change request on F-048's contract (as CR-F037-05 did for `PackItem.kind`) and have a person apply it before merge, or record a human decision that the failure is accepted.
- Test evidence is incomplete: the full `npm test` was never completed (implementation-notes T074: stopped after about 80 minutes), and about 274 failed tests are recorded in `--changed` runs (H1 now cleared, so that count is out of date and unknown). The secret scan was not run and `check_traceability.py --feature 037 --stage implement` fails (**Observed**: "Requirements without tests: NFR-INT-01", plus "Tasks without trace IDs: T078"). WVR-E2E-01 requires one full run in the G5 round. Fix: run the full suite to the end (or per-area) and record the failed-file list with cause for each, run the scan, and have a person decide the traceability row (approved `traceability.md` row `NFR-INT-01 | T028 | n/a` needs a test id) and give T078 a requirement id or note.

## Worth fixing
- T078 (`test-results/register-duplicate-timing.json`) is unticked and the file still shows as modified in the working tree; restore it so the PR does not carry unrelated churn.
- Two `local-start-simulation` cases time out at the default 5 s (pass at 30 s) and port 3000 conflicts were seen; the start cases this feature changed should be shown passing at default limits or the limit raised by a person.
- `tests/integration/local-start-simulation.test.ts` and `public-feeds-engine.test.ts` were edited beyond the two table rows / set-up the tasks allowed in places (the notes say set-up only, assertions unchanged); a person should confirm against the diff.
- The pull request's "How to read this change" exists in implementation-notes (line 207); confirm the PR body copies it.

## Checked and found sound
- Observed: `npm run type-check` passes; `npm run lint` passes (token-use 0 findings). Build, residency and graph-scopes were taken from the implementer's T074 record (Inferred, not re-run by me).
- Tasks T001 to T076 are ticked; the limiter code (`limits.ts`, `http-client.ts`) matches the stated numbers (5,000 ms try, 2 retries, 45,000 ms budget, 10 requests a second, 1 MiB reply cap, 3-failure breaker).
- Credentials go only in `Authorization`; parameters pass a declared-name data-class filter; mode is simulated only; no connector set live.
- Threat-model table maps each threat to a test file.
