# F-016 hand-off: pipeline additions and work for a person (T039)

**Feature:** F-016 interaction history and the timeline building block. **Mode of every job below:** simulated (mocks, no tenant).

## What to install

`pipeline/proposed/ci-f016-additions.yml` holds one job. Add it to `.github/workflows/ci.yml` (or install the file
beside it). A person does this; the build agent may not write under `.github/` (AGENTS.md). Nothing under `.github/`
was written.

| Job | Command | Why |
|---|---|---|
| `interaction-performance` | `npm run test:perf:interactions` | Fails the build when SC-010 is missed: 95% of person and organisation page loads with the first timeline page within 3 s, 95% of keyword filters within 5 s (NFR-PERF-02, NFR-PERF-03). The report `test-results/interaction-timeline-performance.json` is kept |

Who installs it: the tech lead. To make it a required check, the product owner adds its name to the branch rule.

## Read this before you make the job required

- **The browser run has not been run.** Ports 3000 and 5173 were held in the build session, so
  `npm run test:perf:interactions` is `not run` and no page-load or filter figure exists yet. Run it once on a free
  machine and read `implementation-notes.md` (T039) before making the job required.
- **The store-call budgets are not met for two doors.** The vitest check `tests/system/interaction-store-calls.test.ts`
  measured (Observed) 12 store calls for a person's timeline page (plan 8) and 11 for `getInteraction` (plan 7). The
  organisation page is at its budget (14 of 14) and a create is at 6 of 6. The browser job above also counts store
  calls for the two timelines, so it fails on the person page until a person decides: change the code (batch the
  organisation and role reads in `entryPeopleOf`, which touches F-014's shared reader) or change the budget in the plan.
- No new package: the job uses Playwright, already in `package.json`.

## What a person must still run in sandbox mode

Mock results are early warning, never proof (AGENTS.md). Evidence for these comes from a real service:

1. **CR-F016-01 contract suites in sandbox mode** (the UST tenant or the vendor test system); CR-F016-06's after the
   product owner approves it (DEC-F016-09).
2. **Dataverse forms of part C**, and whether row security can also hide drafts (OI-F016-01, OI-F016-02).
3. **The on-behalf-of exchange** before any sandbox "View source" (OI-F017-03).
4. **Ring-fence evidence** (access rules, AI behaviour and report security) comes from the real services, not the mocks.
5. **OI-F016-08**: the change it needs in the permission register (human-owned, not edited here).
6. **Reading level (RC-F016-RL)** at G5, by the named reviewer (see `implementation-notes.md`).
