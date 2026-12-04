# Quickstart — validating F-013 in simulated mode

**Ready for review.** How a person checks, after implementation, that the feature works end to end. No tenant, no
internet, synthetic data only. Details of each check are in `test-strategy.md`; interfaces in `contracts/`.

## Prerequisites

- Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`); `npm ci`.
- The pack and seeds generated and valid: `npm run generate` then `npm run validate`.
- The identity seed `data/synthetic/seeds/sys-001.json` has a matching approved directory review (F-004 FR-033). If
  the pack regeneration changed it, a person records a new review first (OI-F013-02).
- A local certificate: made by the start command (`scripts/create-local-certificate.ts`).

## 1. One command starts everything (Story 1)

```bash
npm run start:local
```

Expected: one `local-start: part=<name> url=… result=ready` line for each part in `contracts/local-system.md` LS-02,
including `backend`, `background-service` and `web-app`, then `local-start: ready-in-seconds=<n>` with `n` under
300. Stop with Ctrl+C; every port is released.

Refusal check: start with a profile whose mode is `live` (`--profile <path>`): the command prints "Live mode is not
allowed in a simulation environment. Nothing was started." and exits 1.

## 2. Every built door answers

```bash
npm test -- tests/system/door-inventory.test.ts
npm run probe
```

Expected: the inventory reports 0 unwired operations across the contracts in `scripts/local-system/served-contracts.ts`;
the probe report lists a result for `listRecords`, `getRecord` and `searchRecords`.

## 3. Lists, record pages and search in the browser (Stories 2, 3)

Open `https://127.0.0.1:5173/`, sign in as a seeded user (the identity mock's sign-in page lists them), then open
`/framework/records/issue` (the simulated-only proving page, DEC-F013-02). Page through, sort, filter, search for a
planned term from `data/synthetic/answer-key/framework-answer-key.json`, open a record, come back. Compare with the
user's answer-key entry. Open a record id from the entry's `mayNotOpen` by its address: "We can't find that record…".

## 4. Saves never lost silently (Story 4, through the test-only door)

```bash
npm test -- tests/system/framework-form.test.ts
```

Runs TS-25 and TS-26 with the records mock in each fault mode through the shared helper with
`{ provingWriteDoor: true }`. This is GAP-F013-01: F-014's first write door repeats it through a product door.

## 5. Everything else

```bash
npm run build && npm run lint && npm run type-check && npm test
npm run test:e2e
npm run test:perf:framework
```

Expected: all pass; the performance run reports the 95th percentiles under 3 s (pages) and 5 s (search), and LCP and
INP for information.

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
