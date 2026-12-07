# NFR verification plan (D05) — F-016

**Ready for review.**

| NFR | Target | Method (simulated, Local pack) | Evidence | Carried |
|---|---|---|---|---|
| NFR-001 / NFR-PERF-02 | record page with first timeline page ≤ 3 s for 95% | `npm run test:perf:interactions` (new script: `playwright test --config tests/performance/playwright.interactions.config.ts`), 40 runs per person and organisation in the answer key | TS-32 report | 200 users, year-3 volumes: F-036 |
| NFR-001 / NFR-PERF-03 | keyword filter ≤ 5 s for 95% | same script, each planned keyword | TS-32 | F-036 |
| NFR-PERF-10 / IA-11 | store-call budget per door | records-mock call log per door: person timeline ≤ 8 (interactions ≤ 3 incl. post-filter pages, links 1, people 1, organisations 1, access-log 1, settings 1 cached per request); organisation ≤ 14 (roll-up ≤ 3, chunk queries ≤ 3, links 1, people 1, organisations 1, access-log 1, settings 1, plus post-filter pages within the 3-page cap); `getInteraction` ≤ 8 (coordinator decision, 7 Dec 2026, under DLG-001); writes ≤ 6 (reads for facts + one change set + log) | TS-32 | request usage report: F-036 |
| NFR-002 | WCAG 2.1 AA, keyboard, no colour-only signal, responsive, Year 8 | axe, keyboard walk, three widths (TS-33); RC-F016-RL reviewer check | TS-33 | independent audit: F-036 |
| NFR-003 | no tenant, no internet; mock ≠ proof | offline config (TS-35); sandbox rows in `test-strategy.md` for a person | TS-35 | — |
| NFR-UX-10 / IT-121 | plain message, nothing lost | five fault modes per door (TS-28) | TS-28 | — |
| NFR-RF-01 | ring fence on every new surface | probe, canary sweep (TS-03, TS-08) | TS-03, TS-08 | re-run each release: F-036 |
| NFR-INT-09 | start < 5 min | no new start step beyond gateway construction | TS-02 | — |

**Settings cache**: `interaction.types` is read at most once per request (no cross-request cache; IA-12).

## Sources used

As `plan.md` "Sources used".
