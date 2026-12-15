# NFR verification plan (D05) — F-033

**Ready for review.** Each non-functional requirement of the spec and each product NFR this feature touches, with its
target, how it is verified, where, when, the evidence, and the owner. Simulated evidence is early warning (P18).

| NFR | Target (source) | How verified | Environment | When | Evidence | Owner |
|---|---|---|---|---|---|---|
| NFR-001 (spec) audit of every migration action | 100% of import, check, action, load, merge, sign-off and refusal logged with user, time, record | TS-14 | local, simulated | implement (T-tasks), converge | `tests/system/migration-audit.test.ts` run output | tech lead |
| NFR-002 (spec) rehearsal repeatable | two simulated rehearsals, 0 difference from the answer key | TS-13 | local, simulated | converge | rehearsal report in `governance/packs/033-migration-import-and-knowledge/evidence/` | data steward (reviews), tech lead (runs) |
| NFR-003 (spec) export logged and alerted | 100% exports logged; alert above 500 rows | TS-22 | local, simulated | implement, converge | test output, security-monitoring mock log | security lead |
| NFR-004 (spec) mocks start offline ≤ 5 minutes | ≤ 300 s, no network | TS-34 | local, offline config | implement | timed start-up output | tech lead |
| NFR-005 (spec) accessibility | 0 serious or critical axe findings; keyboard complete; Year 8 words | TS-37, reviewer check RC-F033-RL | local | implement, G5 | Playwright axe report | frontend lead |
| NFR-PERF-02 page response | ≤ 3 s at the 95th percentile for UI-01, UI-03, UI-07, UI-08 | TS-41 | local, simulated (sandbox by a person) | converge | `npm run test:perf:migration` report | tech lead |
| NFR-PERF-10 store calls | check ≤ 3 per row + 3; load ≤ 4 per row + 2 | TS-41 | local, simulated | converge | store-call counter output | tech lead |
| NFR-INT-06 no direct calls | 0 direct calls from the web app to Graph or Dataverse | dependency-cruiser rule and TS-02 door inventory | CI | implement | lint output | tech lead |
| NFR-INT-08 class filter | 0 values above `general-personal` sent to SYS-022; SYS-005 reads only | TS-21, TS-35 | local, simulated | implement | test output | security lead |
| NFR-INT-09 retry and throttling | five fault modes handled per connector | TS-32 | local, simulated | implement | contract test output | tech lead |
| NFR-INT-11 mock parity limits | mock description lists what is left out | TS-34 | local | implement | description test | tech lead |
| NFR-SEC ring-fence (GTE-RF-01) | 0 rows or canaries outside scope on every new read door and exported workbook | TS-03 | local, simulated | implement, converge | probe report | security lead |
| NFR-RES residency (GTE-RES-01) | every component and connector location `Australia` | `check_residency.py`, TS-35 | CI | implement | script output | compliance owner |

Sandbox verification of OI-01, OI-03, OI-F017-03 and OI-F033-03 is run by a person; it is not agent evidence.

## Sources used

As `plan.md` "Sources used".
