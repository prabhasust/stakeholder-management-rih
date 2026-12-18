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

- **The job passes today.** Observed on the build machine: p95 1,317 ms person page, 1,800 ms organisation page, 296 ms
  keyword filter; the two timeline store-call checks are inside their budgets (person 8 of 8).
- **One store-call budget is still missed, outside this job.** `tests/system/interaction-store-calls.test.ts` measures 8
  store calls for `getInteraction` against the plan's 7 when the owner is not one of the interaction's people. The
  ordinary `npm test` job is red on those two tests until a person decides (see the G5 pack).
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
