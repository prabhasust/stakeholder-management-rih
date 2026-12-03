# F-010 Implementation Notes: Web App Shell

Branch `sdd/F-010`. Nothing was committed, pushed or opened as a pull request (implement-guardrails). Evidence is **Observed**
(run in this session) unless marked **Inferred** or **not run**.

## How to read this change

1. **Stop first.** The run stopped at T037 (F-008 is not merged into this base). Read "Stop note" below.
2. **Contract and profile 1.1.0.** `tests/fixtures/environment-profiles/*.json` hold the 1.1.0 profiles (group-to-role mapping, shell settings). `services/bff/src/config/environment-profile.ts` now checks them against `specs/010-web-app-shell/contracts/environment-profile.schema.json`.
3. **Roles.** `packages/navigation-catalogue/` holds the 15 navigation items, the nine role identifiers and labels, and `allowedItemKeys`. `services/bff/src/auth/hub-roles.ts` turns hub groups into roles; `auth-decision.ts` has the new step 9 (`no_hub_role`); `api/me-route.ts` returns `roles` and `environmentMode`.
4. **Tests** are named by task in the "Task evidence" table below.

## Bundle budget (T001, DG-08)

- **Observed:** the first-load JavaScript of the production build on the base is **144,610 bytes gzip** (one script, `assets/index-*.js`), measured with `tests/helpers/bundle-size.ts` over the output of `tests/helpers/web-build.ts` (Vite's `build` with `NODE_ENV=production`, fixture profile `simulated.json`). The measurement ran before any change to `apps/web` code; the only earlier change under `apps/web` was the regenerated types file `bff-types.ts`, which holds no runtime code.
- **Budget (measured + 20%): 173,532 bytes gzip** (144,610 × 1.2, rounded down).
- **Deviation:** the task says "`npm run build`, then the gzip size". `npm run build` is `tsx scripts/validate-foundation.ts` and writes no web bundle, and `npx vite build` was not permitted in this run, so the figure comes from the Vite `build` call the existing test helper makes. Same configuration file (`apps/web/vite.config.ts`).

## Stop note (G01)

**Blocked at T037.** `data/synthetic/directory/generation-log.json` ends at `GEN-003`, pack `2.2.0`, and `data/synthetic/config/pack.json` is `2.2.0`. F-008's regenerated identity seed (GEN-004, pack 2.3.0) and its review record are not in this branch's base (branch `sdd/F-008` exists but is not merged into `main`). H1 is not true, so T037 and every later task in Phase 3 (T038 to T042) did not run, and nothing in the repository was changed for them. Phases 4 onward were not started: their end-to-end tests need H2.

## Task evidence

(filled in as tasks are ticked; see the end of this file)

## Plan documents updated

None so far.
