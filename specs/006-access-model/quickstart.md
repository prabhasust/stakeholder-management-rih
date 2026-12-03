# Quickstart — validate F-006 Access model

**Ready for review (G3).** A run guide for a person or CI to prove the feature works end to end in **simulated mode**. No tenant, no internet, synthetic data only. Contracts and rules are in `contracts/` and `data-model.md`; this guide does not repeat them.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` engines); `openssl` on the path (records mock TLS, F-005).
- A clean checkout of `sdd/F-006` after implement.

## 1. Build and check

```bash
npm ci
npm run build
npm run lint
npm run type-check
```

Expected: each exits 0.

## 2. Regenerate the pack and seeds

```bash
npm run generate
npm run validate
```

Expected: `data/synthetic/generated/pack.json` and all 24 files in `data/synthetic/seeds/` carry `packVersion` `2.4.0`; `data/synthetic/generated/seeded-hub-users.json` exists with 44 entries; the answer key has `accessExpectations` with `accountCounts` 39, 45 and 43 (data-model §11). Re-running gives byte-identical output (fixed seed).

## 3. Run the access suites

```bash
npx vitest run tests/unit/access- tests/contract/access- tests/integration/access- tests/security/access- tests/unit/generator-access-
```

Expected: all pass. Key observations (test-strategy.md §2):

| Scenario | Test | You should see |
|---|---|---|
| Role matrix (Story 1 sc. 4) | T-ACT-02 | 100% of answer-key rows match |
| Canary sweep (Story 2 sc. 5) | T-CAN-01, T-CAN-02 | 0 of 54 canaries returned outside scope or clearance (40 pack, 12 N2, 2 hub-wide `sensitive` and `restricted`) |
| Refusal of a user with no role is logged (Story 1 sc. 10) | T-LOG-10 | One `refused` entry, receipt `role`, written by the service identity |
| 101 records read in one request | T-LOG-14 | Two linked entries; every id held |
| Access report export pages | T-EXP-02 | Pages of 10,000; no entry dropped |
| Repair | T-FC-03, T-FC-04 | Only restore or map the repair group; everything else refused |
| Hidden fields (Story 2 sc. 6) | T-MASK-01 | Every hidden field `null` for users without the profile |
| Settings change (Story 3 sc. 1, 2) | T-SET-01, T-SET-02 | Effect on the next request; one log entry each |
| Scope change cascade (Story 3 sc. 5) | T-SCH-04 | Children and links re-set; counts 2 and 3 in the entry |
| Log and "who saw what" (Story 4 sc. 6) | T-LOG-08 | Exactly the expected entries, in time order |
| Fail closed (Story 1 sc. 14) | T-FC-01 | Every business request refused |
| Refusal coverage (Story 1 sc. 16) | T-REF-01 | 11 of 11 reasons have a case and a test |

## 4. Start the mocks and try the routes by hand (optional)

```bash
npm run start:local
```

Then, with a mock token for a seeded user (F-002 mock-control issues one per `hubUserId`):

- `GET https://localhost:4443/api/v1/me/access` → the user's roles and areas (`contracts/access-bff.openapi.yaml`).
- As the compliance reviewer: `GET /api/v1/access-log/entries?from=...&to=...` → entries; as anyone else → 403.
- As the hub administrator: `POST /api/v1/access/settings/impact` → four totals (the two user totals are `null` outside simulated mode).
- As the compliance reviewer: `POST /api/v1/access-log/exports` → a CSV page; send `X-Continuation-Token` back as `continuationToken` for the next page.

## 5. Ring-fence probe and platform match (early warning)

```bash
npm run probe
npm run check:access-platform -- --mode simulated
```

Expected: the probe's `access.denied` matches carry `door=` and `requestId=` (FR-035); the platform check reports no difference against the mocks and prints "sandbox: not run".

## 6. Offline proof

Run the suites of step 3 with network access denied (`tests/support/offline-setup.ts`). Expected: pass (NFR-001).

## Sandbox (a person only)

The same suites with the profile mode `sandbox` against the UST simulation tenant, after the Dataverse solution feature (DEC-F005-02) has built the tables, security roles, column profiles and the bound action; then `npm run check:access-platform -- --mode sandbox`. The agent never runs this.
