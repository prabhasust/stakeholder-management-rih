# Quickstart: validate F-034 in simulated mode

A run guide for a developer or reviewer. It needs no tenant and uses synthetic data only. The detail of each check is in `test-strategy.md`; the shapes are in `contracts/` and `data-model.md`.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0 (`package.json` engines).
- `npm ci`.
- Generate the pack: `npm run generate`, then `npm run validate` and `npm run reconcile`.

## Start everything

```sh
npm run start:local        # records mock, identity mock, backend, web app (simulated mode only)
```

## Scenarios

1. **The administrator keeps a list (Stories 1 and 2).** Sign in as the seeded hub administrator (`personaKey` `hub-administrator`).
   - Open **Admin** under Care and choose **Reference lists** → Role.
   - Add the role named in the answer key's first scripted step, then move it up.
   - Sign in as a seeded engager and open a form that picks a stakeholder role: the new role is offered in its place.
   - Back as the administrator, retire it. The engager's picker no longer offers it, and a record that already carries it shows it marked "Retired".
2. **Settings (Story 3).** Admin → **Settings**. Change "Stale relationship threshold" to the scripted value. As a business user, `GET /api/v1/settings/stale.days` returns it. Enter 0: the field says what to change, and nothing is saved.
3. **Nobody else can change anything (Story 4).** Sign in as any other seeded user: Admin is not in the menu, and `/admin` shows the refused page. `npm run probe` passes.
4. **Usage and measures (Stories 5 and 6).** Admin → **Usage**: the current week and the previous week match `answer-key/admin-answer-key.json` `usageWeeks`. **Success measures**: Commitments shows "Not met" (one migrated commitment has no due date); Capture rate shows "Not measured yet" and names F-018.
5. **Access report (Story 9).** Sign in as the seeded compliance reviewer. Open **Access report** under Care, choose a period from `accessReportPeriods`, and compare the rows.
6. **The CR-03 migration, after CR-03 is accepted.** `npx tsx scripts/migrations/cr03-reference-values.ts --target mock` against a records mock started on the pre-migration seed. Every interaction keeps its type, and the per-code counts match `codeCounts`.

## Automated

```sh
npm test                    # unit, component, contract, integration, security (Vitest)
npm run test:e2e            # browser suites, including admin-*.spec.ts and access-report-*.spec.ts
npm run probe               # ring-fence probe over every door
```

The 95% page-load run is not part of this guide. It belongs to the end-to-end performance pass before F-036 (WVR-PERF-01).
