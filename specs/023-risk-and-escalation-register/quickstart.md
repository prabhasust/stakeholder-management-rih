# Quickstart — validating F-023 (simulated mode)

**Prerequisites**: Node.js 24.18.0, npm 11.16.0, this branch, no tenant, no internet. Contracts: `contracts/`; data
model: `data-model.md`; tests: `test-strategy.md`.

## 1. Build the pack and check it

```bash
npm ci
npm run generate      # the pack at its next free version, with the F-023 cases (FR-026)
npm run validate
npm run reconcile     # Local pack counts within 5%
```

Expected: `answer-key/risk-answer-key.json` and the records seed with 59 risks, 3 escalated (TS-33, TS-34).

## 2. Run the checks

```bash
npm run build && npm run lint && npm run type-check
npm test -- tests/contract/risk-bff-contract.test.ts      # TS-01, first
npm test -- tests/system/risk- tests/security/risk- tests/contract/record-store-f023
npm test -- tests/system/access-probe-risks.test.ts       # TS-03, the probe's risk record doors
npx vitest run tests/security/foundation-scan.test.ts && gitleaks detect --source . --config .gitleaks.toml --no-banner
```

## 3. See it working

```bash
npm run start:local
```

Sign in as a seeded engager and open `/risks`: the register lists the risks that user may open, escalated first;
switch to the matrix; open `RSK-READY`, escalate it to ELT, and read the "people will be told" message; clear it with a
note. Then `npm run test:e2e -- risks` and `npm run test:perf:risks` (TS-25 to TS-29, TS-39).

## 4. Sandbox (a person, not the agent)

Run `tests/contract/record-store-f023.contract.test.ts` with the sandbox profile against the UST tenant (TS-32), and
confirm:

- OI-F023-01: the rating is recalculated inside a change set.
- OI-F023-02: the role on the history and event tables is create and read only.
- OI-F023-10: column security on the escalation note mirrors the one on the risk description.
- OI-F023-11: a user who may edit a risk may add and end its links and relations, and no wider.

Record the result in the G5 pack.
