# NFR verification plan (D05) — F-032

**Ready for review.**

| NFR (spec) | Baseline IDs | Target | Method in this feature | Environment | Evidence | Test | Owner | Carried |
|---|---|---|---|---|---|---|---|---|
| NFR-001 | NFR-PERF-08 | in-hub entry and Teams message within 5 minutes of the event | a few single deliveries per kind (6 kinds); the run history's `triggeringEventTime` and `resultReadyTime`, and the row's `raisedOn` and `teamsSentOn`; job runs every 60 s | simulated, `startSystem()`, simulated clock | `test-results/notification-delivery.json` | T-PERF-01, T-REM-05, T-POS-01, T-ESC-01 | tech lead | load and repeated runs: end-to-end pass before F-036 (WVR-PERF-01, A-06) |
| NFR-002 | NFR-SEC-D01 | TLS 1.2 or higher to Teams and its mock | connector and mock refuse lower TLS and plain HTTP | simulated | test log | T-TLS-01, T-MODE-10 | security lead | real endpoint: sandbox (person) |
| NFR-003 | NFR-INT-09; MS-30 | simulated suite passes with no tenant and no external system | whole F-032 suite with network blocked | CI | CI run | T-OFF-01, T-MCK-01 | test lead | — |
| NFR-004 | NFR-ARC-01, NFR-ARC-02; MS-02 | Teams data in Australia | CON-04 refuses to be enabled unless the recorded location is `Australia`; `check_residency.py` | simulated | test and script output | T-MODE-03, T-MODE-11 | architect | OI-03 (catalogue owner) before sandbox |
| NFR-005 | NFR-PERF-10; CF-07 | 50% headroom against Teams' limit | own limiter with a test-only limit holds back extra calls, loses none | simulated | test log | T-MODE-09 | architect | headroom measure: F-036 |
| — | NFR-UX-01, 03, 04 | WCAG 2.1 AA; 4.5:1 (3:1 large and parts); no colour-only | axe on header control and profile section at 1440×900 and 390×844; P21 pictures compared with `design/design-system.md` | simulated, Playwright | axe report, pictures | T-LIST-08, T-PIC-01 | product owner | independent audit: F-036 |
| — | NFR-UX-02 | Edge, Chrome, Teams desktop and mobile | Playwright Chrome and Edge; Teams desktop and mobile by a person | simulated / person | run log | T-LIST-09 | test lead | Teams clients: a person before G5 |
| — | NFR-UX-05 | keyboard only, visible focus | keyboard walk-through | simulated, Playwright | trace | T-LIST-10 | product owner | — |
| — | NFR-INT-03, NFR-AVL-11 | nothing lost or doubled | fault modes, retries, repeat runs | simulated | test log | T-CON-04 to T-CON-12, T-REM-04 | tech lead | — |
| — | NFR-INT-09 / SIM-MCK-14 | all mocks ready within 5 minutes | one start command | simulated | start log | T-MCK-01, T-START-01 | tech lead | — |

## Results (T113; the table above has no results column, so they are here) — Observed, simulated mode

| NFR | Result |
|---|---|
| NFR-001, NFR-PERF-08 | One delivery of each of the 6 kinds, through the doors and the job (`tests/system/notifications-perf-kinds.test.ts`, 7 of 7 pass). From the row's `raisedOn` to the Teams message: every kind under 0.3 s against a limit of 300,000 ms (reminder 124 ms; owner change 200 and 202 ms; risk escalation 156 to 162 ms; the position kinds are in `evidence/notification-delivery.json`, which the test writes). The job runs every 60 s and each Teams call is bounded at 30,000 ms, so the worst case is one interval plus one call bound, inside 5 minutes. |
| NFR-PERF-10 | The connector's own limiter holds back extra calls and loses none (T-MODE-09, `tests/integration/teams-modes.test.ts`). |
| Load | Load runs go to the end-to-end pass under WVR-PERF-01; the 50% headroom measure against Teams' real limit is F-036's. Single deliveries on a mock are early warning, not proof (NFR-INT-11). |

## Sources used

As `plan.md` "Sources used".
