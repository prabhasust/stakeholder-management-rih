# F-010 Run Book: Web App Shell (T102)

Mode: **simulated** (mocks, no tenant). Sandbox runs are a person's (H6, H9). Source: plan.md "Commands",
"Performance and reliability", "Cost, run and support impact" and "Rollback"; G3 carry-in 2.

## Run steps

| Step | Command | What you see when it works |
|---|---|---|
| 1. Generate the pack, seeds and shell answer key | `npm run generate` then `npm run validate` | "Pack validation passed"; pack 2.3.0; a new generation entry in `data/synthetic/directory/generation-log.json` with review `pending` until a person writes its review record (H2) |
| 2. Start the mocks and the backend | `npm run start:local` | One `local-start: … result=ready` line per part. Until the F-010 seed's review record exists, the start refuses the seed (F-004 seed review check, threat T-18) |
| 3. Start the web app | `npm run dev:web`, then open `https://127.0.0.1:5173/` | The sign-in page with the status strip and "SIMULATED DATA" |
| 4. Contrast report | `npm run tokens:contrast` | `test-results/contrast-report.json` with `allPass: true`. For another brand: `tsx packages/design-tokens/write-contrast-report.ts --profile <profile file>` |
| 5. Performance | `npm run test:perf:shell` | Builds to the system temporary folder, serves with `vite preview`, writes `test-results/shell-performance.json`; the test passes when p95 load ≤ 3000 ms, LCP ≤ 2500 ms and input ≤ 200 ms |
| 6. End-to-end | `npm run test:e2e` | All specs pass in simulated mode. Other web modes and the second brand: `npm run test:e2e:mode-sandbox`, `test:e2e:mode-missing`, `test:e2e:mode-unrecognised`, `test:e2e:second-brand` (each sets `SRIH_PROFILE`; against the mocks a non-simulated mode cannot sign in, by design) |

To show the shell as a Teams tab locally, open `https://127.0.0.1:5173/?host=teams&theme=dark&page=stakeholders`.
`theme` takes `default`, `dark` or `contrast`; `page` takes a navigation item key; any other value is ignored.

## What is monitored

- F-010 adds no runtime component and no new log type. The backend writes one `request.refused` log line with reason
  `no_hub_role` (correlation id included, no token and no group id) each time an account whose hub groups grant no
  role calls `GET /api/me` (`tests/integration/f010-no-hub-role.test.ts`, T096).
- Delivery of those lines to monitoring, and any alert on them, is **F-008's**. F-010 defines no metric and no alert.
- What users are told when the backend is down is in plan.md "Performance and reliability"; the browser keeps
  nothing about the user while the hub is unavailable.

## Rollback

1. Revert the F-010 commits (one revert of the feature merge).
2. Effects: F-004's `SignedInHome` returns; `GET /api/me` returns to 1.0.0 and the environment profile to 1.0.0;
   `packages/design-tokens/`, `packages/navigation-catalogue/` and the shell answer key are removed.
3. The seeds, identity answer key and generation log return to **F-008's seed: pack 2.3.0, generation GEN-004**,
   whose review record still matches the restored seed hash. **No regeneration** and no new review are needed.
4. A person who updated a profile in `environments/` to 1.1.0 reverts it (H8).
5. No tenant, Azure resource, store or data migration exists to undo. Cost: one revert.

**Note:** plan.md "Rollback" still says the revert returns to "pack 2.2.0 / GEN-003". That was written before F-008
merged. **G3 carry-in 2 supersedes that wording**: F-010 builds on F-008's seed, so a revert returns to F-008's seed
(pack 2.3.0, GEN-004). `implementation-notes.md` records the same.

## Browser marks a support person may need to clear

| Mark | Where | Cleared |
|---|---|---|
| `srih.privacyNoticeSeen` = `yes` | `localStorage` | Never by the hub; clear the site's data to see the notice again |
| `srih.navigationCollapsed`, `srih.host`, `srih.teamsTheme` | `sessionStorage` | At sign-out, at time-out, and when the tab closes |
