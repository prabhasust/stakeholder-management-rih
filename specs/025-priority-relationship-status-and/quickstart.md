# Quickstart — validating F-025 (simulated mode)

**Prerequisites**: Node.js 24.18.0 and npm 11.16.0; `npm ci` done; no tenant and no internet needed. Contracts:
`contracts/relationship-bff.openapi.yaml`; data model: `data-model.md`; tests: `test-strategy.md`.

## 1. Build the pack and check it

```bash
npm run generate     # pack with 600 assessments and the relationship answer key (next free minor version)
npm run validate     # pack checks (cast, simulation domains, no barred identifiers, simulated marks)
npm run reconcile    # Local counts within 5% (SYN 9.1)
npm test -- tests/integration/relationship-pack.test.ts   # TS-34, TS-35, TS-36
```

Expected: 600 assessments in `data/synthetic/seeds/sys-006.json`; every FR-025 case in
`data/synthetic/answer-key/relationship-answer-key.json`; exactly 4 stakeholders needing attention at T for the S&E
Lead (or the DEC-F025-10 outcome recorded).

## 2. Contracts and doors

```bash
npm test -- tests/contract/relationship-bff-contract.test.ts    # TS-01 (first task)
npm test -- tests/system/door-inventory.test.ts tests/system/relationship-door-inventory.test.ts   # TS-02
npm test -- tests/system/access-probe-relationships.test.ts     # TS-03
npm test -- tests/system/relationship- tests/security/relationship-   # TS-04 to TS-16, TS-19, TS-38
npm test -- tests/contract/record-store-f025                     # TS-27, TS-28
```

## 3. Screens

```bash
npm run start:local          # then open /priority-map, /priority-map?view=map, /priority-map/heat-map,
                             # /priority-map/needs-attention, a person and an organisation page, and Home
npm run test:e2e -- tests/e2e/relationship-   # TS-17, TS-20 to TS-25, TS-29, TS-30
```

Expected: a seeded S&E Lead sees the list, map and heat map equal to the answer key; a seeded Executive sees "Hidden"
and M-07; no screen shows a score.

## 4. Speed (quick, WVR-PERF-01)

```bash
npm run test:perf:relationships   # new script: playwright test --config tests/performance/playwright.relationships.config.ts
```

## 5. Sandbox (a person, not the agent)

Run `tests/contract/record-store-f025-assessments.test.ts` in sandbox mode against the UST tenant, as F-005's sandbox
hand-off describes. Check OI-F025-02: the store role allows create and read only on `srih_assessment`, create only for
owners, and hides the eight opinion columns from non-holders.

## As built (T094)

Door checks: npm test -- tests/system/relationship-door-inventory.test.ts tests/system/access-probe-relationships.test.ts. Browser: npm run test:e2e -- relationship-. Review pictures: npm run test:e2e:shots-relationships. Speed: npm run test:perf:relationships.
