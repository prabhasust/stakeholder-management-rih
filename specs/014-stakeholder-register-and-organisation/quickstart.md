# Quickstart — validate F-014 end to end (simulated mode)

**Ready for review.** Run guide only; behaviour is defined in `contracts/` and `data-model.md`. No tenant, no internet.

## Prerequisites
Node.js 24.18.0, npm 11.16.0 (`package.json` engines). Repository checked out on `sdd/F-014`.

## Steps

| # | Command | Expected |
|---|---|---|
| 1 | `npm ci` | installs; no new dependency in `package.json` |
| 2 | `npm run generate` then `npm run validate` and `npm run reconcile` | pack `2.6.0`; `answer-key/register-answer-key.json` written; checks pass; Local counts within 5% |
| 3 | `npm test -- tests/contract` | register contract, CR-F014-01 and CR-F014-02 contract and fault tests pass (TS-01, TS-34, TS-35) |
| 4 | `npm test -- tests/system tests/security` | register doors served by the started system, answer-key comparisons, ring fence, sync (TS-02 to TS-33, TS-42) |
| 5 | `npm run probe` | every register read door probed; 0 out-of-scope rows (TS-03) |
| 6 | `npm run start:local` | result lines include the backend serving `/api/v1/register/*`; open the web app and sign in as a seeded engager |
| 7 | In the app: **Stakeholders** → search a cast surname → open the person | page shows details, owners, Roles seen, linked lists; no "scope" word |
| 8 | Run the scenario trigger `internal-people-sync` (as `directory-pickup` is run today, `scripts/hub-job-triggers.ts`) | each seeded account has one internal person; a second run creates no second person and adds no history entry |
| 9 | `npm run test:e2e` and `npm run test:perf:register` | journeys, accessibility, performance budgets pass (TS-39, TS-40, TS-43) |
| 10 | `npm run build`, `npm run lint`, `npm run type-check` | pass |

## What a person does (not the agent)
Sandbox runs of the CON-08 and CON-01 suites; OI-F014-01 vendor facts; the directory-sync security role (OI-F014-04);
the directory review if `sys-001.json` changed (OI-F014-03).
