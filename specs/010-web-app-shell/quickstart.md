# Quickstart: validate the Web App Shell (F-010)

Simulated mode only, no tenant, no internet. Contracts: [contracts/](./contracts/). Data: [data-model.md](./data-model.md).

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` `engines`); `npm ci` done.
- Local certificate: `npm run start:local` creates `.local/tls/` on first run (F-004).
- Playwright browsers installed once: `npx playwright install chromium` (F-004 set-up).
- The regenerated identity seed (GEN-004) has a review record written by a person (plan DG-11); until then tests
  that sign in seeded users are refused by F-004's seed review check, by design.

## 1. Generate the pack and the shell answer key

```bash
npm run generate
npm run validate
```

Expected: pack 2.3.0; `data/synthetic/answer-key/shell-answer-key.json` written; running `npm run generate`
twice gives a byte-identical answer key (`git diff --exit-code data/synthetic/answer-key/shell-answer-key.json`).

## 2. Check the tokens

```bash
npm run tokens:contrast
```

Expected: `test-results/contrast-report.json` with `"allPass": true`.

## 3. Unit, component, contract and integration tests

```bash
npm test
```

Expected: all pass, including the marker table (`environment-mode.test.ts`), the refused message, the
`no_hub_role` refusal and the 1.1.0 contract tests.

## 4. Run the shell by hand

```bash
npm run start:local -- --profile tests/fixtures/environment-profiles/simulated.json
npm run dev:web
```

Open `https://127.0.0.1:5173/`, sign in as a seeded account (account names are in `data/synthetic/seeds/sys-001.json`; pick
one whose shell answer-key entry is `shell_shown`). Check: Header with app name and "SIMULATED DATA"; the
navigation for that account's roles; Home's title and empty state; `/stakeholders` (if allowed) shows "not
ready yet"; `/admin` as a non-administrator shows the refused message; Ctrl+K opens the palette; the footer
shows placeholder values; the privacy notice appears once per browser.

Teams test host: open `https://127.0.0.1:5173/?host=teams&theme=dark&page=home`.

## 5. End-to-end, accessibility and performance

```bash
npm run test:e2e
npm run test:perf:shell
```

Expected: every shell spec passes; axe reports 0 violations; `test-results/shell-performance.json` shows p95
load ≤ 3000 ms, LCP ≤ 2500 ms, input ≤ 200 ms.

## 6. The five checks before "done"

```bash
npm run build && npm test && npm run lint && npm run type-check
python3 governance/scripts/check_graph_scopes.py && python3 governance/scripts/check_residency.py
```
