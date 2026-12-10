# Quickstart: validate F-037 in simulated mode

**Prerequisites**: Node.js 24.18.0, npm 11.16.0, a clone on branch `sdd/F-037` after implement. No tenant, no internet, no real public source (simulated mode only; live is refused).

## 1. Build the pack and seeds

```sh
npm ci
npm run generate      # pack 2.19.0 (the base 2.18.0 + 1); all seeds re-derived, including sys-013 and sys-023
npm run validate
npm run reconcile     # added after the build: the pack and the seeds agree
```

Expected: `data/synthetic/seeds/sys-013.json` and `sys-023.json` hold the items of `data-model.md` §4 plus 2 fault fixtures each, and record the new pack version. The identity seed needs a person's version-only review records (`GEN-025` and `GEN-009-R15`, DEC-F037-11; the earlier `GEN-017` and `GEN-009-R7` are taken, so use the ids `data/synthetic/directory/generation-log.json` gives) before `start:local` accepts it.

## 2. Start everything with one command

```sh
npm run start:local
```

Expected: the parts `public-feeds-mock` (http://127.0.0.1:3448) and `consultation-portal-mock` (http://127.0.0.1:3449) report ready within 5 minutes (SIM-MCK-14). A call with no token gets 401.

## 3. Read through the connectors

```sh
npm test -- tests/integration/public-feeds tests/integration/consultation-portal
```

Expected: T-DIR-01 to T-DIR-06, T-POL-01, T-CNS-01, T-CNS-02, T-RCP-01, T-RCP-02 pass; results match the answer key (`data/synthetic/answer-key/`), 0 missing and 0 extra (SC-001).

## 4. Faults, access and refusals

```sh
npm test -- tests/integration/public-sources-faults tests/security/public-sources
```

Expected: the five fault modes per mock (T-FLT-01 to T-FLT-07); service persona allowed, everyone else refused (T-ACC-01); the CON-16 identity's lodging refused and logged (T-LDG-01); unlisted source, `live` and `sandbox` refused (T-SRC-01, T-MODE-01, T-MODE-02); no non-`public` field in the mock log (T-DCF-01).

## 5. Scenario samples and the probe

```sh
npm run scenario:samples
npm test -- tests/integration/samples.test.ts tests/integration/scenario-engine-repeat.test.ts
npm run probe
```

Expected: the lines for `samples/directory-change`, `samples/policy-publish` and `samples/user-action` show `result=pass`, so no step is "target not present" (SC-008). The command plays all 14 samples, so its exit code also covers other features' targets; judge the three lines. The two F-043 test files pass with no edit to them. The probe's four public-source sub-doors pass (T-RFP-01).

## 6. Whole suite and checks

```sh
npm run build && npm run lint && npm run type-check && npm test
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py
```

Expected: all pass; no Graph scope added.

Contracts: `contracts/public-feeds-mock.openapi.yaml`, `contracts/consultation-portal-mock.openapi.yaml`, `contracts/public-sources-ports.md`. Data: `data-model.md`.
