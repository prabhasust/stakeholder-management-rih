# NFR verification plan (D05) — F-026 Accountability view

**Ready for review.**

| NFR (spec) | Baseline IDs | Target | How it is verified here | Test | What is left for later |
|---|---|---|---|---|---|
| NFR-001 | NFR-PERF-02, NFR-PERF-03 | List and board load ≤ 3 s, filtered view ≤ 5 s, for 95% of requests | Quick checks under WVR-PERF-01 (approved 9 Dec 2026): a few loads each of the list, the board and three filtered views in simulated mode on the Local pack, plus a planted-delay check; store-call budgets per door (data-model §8) | TS-20, TS-24 | The 95% measure over many loads: the end-to-end performance pass (WVR-PERF-01 follow-up, F-036). Load at 200 users (NFR-PERF-01): F-036 |
| NFR-002 | NFR-UX-01, 03, 04, 05, 06, 09 | WCAG 2.1 AA; 4.5:1 text, 3:1 large text and parts; keyboard with visible focus; never colour alone; FS 9.7 responsive; plain English | axe on S-1 to S-3; keyboard-only run; token lint; pictures at 1440, 1024 and 390 px in light, dark and contrast; words checked against UI-07 | TS-13, TS-14, TS-18, TS-19 | Independent accessibility audit: F-036 |
| NFR-003 | NFR-SEC-D07, NFR-INT-09, 10, 11 | Synthetic data only; simulated suite passes with no tenant and no internet; mocks are not proof | Pack checks; offline run; sandbox runs listed for a person | TS-16, TS-21 | Sandbox evidence for the access rules (a person; `quickstart.md` §4) |
| (FR-016) | NFR-UX-10 | Busy or unavailable store → plain words and a retry | Five fault modes per door | TS-15 | — |
| (FR-010) | NFR-RF-01 | Ring fence on the new view, every filter and column | Ring-fence test, canary sweep, access probe | TS-03, TS-04 | Re-run at every release: F-036 |

Sandbox timing of the up to 31 sequential store pages a door reads (1 settings call and 30 table pages, data-model §8) is
a person's run (`quickstart.md` §4), not an agent's. If it is slow, the option is to read the three tables in parallel;
that is a change to the plan and is decided then.

Evidence goes in the G5 pack as **Observed** runs (command, result). A check not run is reported `not run`, never as a
pass.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | in force | `6a84320bc91a` |
