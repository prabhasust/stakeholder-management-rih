# Quickstart (validation guide): F-039

**Ready for review.** How a person proves the feature in simulated mode once it is built. The commands exist today (**Observed** in `package.json`); the test files named are written by the tasks. Expected results come from the answer key, never typed in. Detail: `test-strategy.md`, `contracts/`, `data-model.md`.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0; `npm ci`.
- No tenant and no internet needed.

## 1. Build the pack, the three seeds and the answer key

```bash
npm run generate     # writes data/synthetic/seeds/sys-015.json, sys-019.json, sys-024.json and the answer key
npm run validate     # pack against the catalogue
npm run reconcile    # seeds against the pack; a hand edit is reported (T-SEED-06)
```

**Expected**: `sys-015` holds 10 accounts, 40 contacts and 2 fixtures; `sys-024` holds 20 calls and 2 fixtures; `sys-019` holds 30 submissions and 2 fixtures (T-SEED-01).

## 2. Start everything

```bash
npm run start:local
```

**Expected**: the parts `dynamics-365-mock` (3464), `portal-site-mock` (3465) and `app-client-mock` (3466) are ready with every other mock within five minutes (T-MCK-01). Setting `CON19_MODE=live` makes the start refuse (T-MODE-01).

## 3. See the fail-closed results (the catalogue as it stands, OI-01 open)

```bash
npx vitest run tests/integration/f039-switch-over.test.ts   # T-IT69, T-IT116, T-IT117
```

**Expected**:
- **CON-19**: `GET /api/v1/dynamics/contacts` gives 503, and the Dynamics mock's log is empty.
- **CON-20**: the app client's 20 calls give 200 with `items: []` and `heldBack: "no_class_approved"` for users with the role, and 403 for users without it, each logged.
- **CON-21**: the `portal-submission-read` job run is `refused` (`location_not_approved`), and the portal mock's log is empty.

## 4. See the data-flowing machinery (test-only catalogue view)

```bash
npx vitest run tests/integration/f039-view.test.ts   # T-IT69-VIEW, T-IT116-VIEW, T-IT117-VIEW, T-FLT-*, T-DCF-*
```

**Expected**: results equal the answer key's `withTestOnlyCatalogueView` block. No `restricted` or `opinion` value appears in any CON-20 reply, and each submission is handed on once.

## 5. Probe and checks

```bash
npm run probe -- --record-doors .sim-output/record-doors-plan.json   # T-PROBE-01
npm run lint && npm run type-check && npm run build && npm test
python3 governance/scripts/check_residency.py
python3 governance/scripts/check_graph_scopes.py                      # no Graph scope added
```

## 6. Sandbox (a person only)

Run T-SBX-01 to T-SBX-03 (`test-strategy.md`) after OI-01 is recorded, the [Confirm] facts are checked (DEC-F039-12), and LIC-013 is priced. The agent does not run sandbox mode.
