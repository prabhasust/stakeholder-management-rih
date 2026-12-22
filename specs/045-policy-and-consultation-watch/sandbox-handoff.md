# Sandbox handoff: F-045 policy and consultation watch

**Status: Needs input.** Everything here is for a person. Nothing in F-045 connects to a tenant, a real source or a client system, and no connector is set to live.

## What a person must run

| # | What | Why it is a person's | Pass when |
|---|---|---|---|
| 1 | Write the GEN-035 identity review record | It is a human-written file; without it no whole-system start works (T035) | `npm run start:local` starts |
| 2 | `npx vitest run tests/system/policy-watch-start.test.ts` | Written, not run (T094, T095) | Job registered, seven doors served, `live` and `sandbox` refused |
| 3 | The browser specs of this feature, the probe and the showcase scenario (T096 to T102, T104) | Need a started system | Specs pass; probe shows every retail-facing door refuses |
| 4 | Full `npm test` and the browser set | Run once, in the G5 round (waiver WVR-E2E-01) | No new failure |
| 5 | Secret scan and Spectral (T113) | No scan command in the repository; Spectral is a person's | Both clean |
| 6 | Rule on the store-request budgets (T058 CONFLICT) | Changes an approved number | Budget or design changed, then `store-budgets.test.ts` passes |
| 7 | Confirm: the "n/a" residency rule in `job-runner.ts`, the F-010 schema 19 to 20 change, five new SafeLogger fields, no `access.denied` event for a source refusal | Each touches another feature's rule or contract | Recorded decision |
| 8 | Decide whether the pack seeds the `policyWatch.*` rows | Until then a started system stores nothing (fail closed) | Rows seeded or accepted as empty |
| 9 | SC-008 | A person's judgement | Recorded |

## Carried elsewhere

| Item | Carrier | Gate |
|---|---|---|
| OI-01 (FS-R2-05) | Product owner | G5 |
| OI-F045-SRC | Product owner, with the compliance owner | G5 |
| WVR-PERF-01 loads | Performance round | G6 |
| FS-R2-14 | F-044 | F-044's gate |
| FS-R3-03 | Product owner | G5 |
| SYN-SEED-06 | F-019 | F-019's gate |
| FS-AIG-01, NFR-AI-11, NFR-AI-12 (not built: no AI in this feature) | Later AI feature | its plan gate |
| FS-NOT-01, FS-NOT-06 (not built: no notification in this feature) | Later notification feature | its plan gate |
