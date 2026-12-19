# Run book, monitoring and rollback — F-031 Data quality, stewardship and weekly digest

**Ready for review.** Drafted by the agent (T129). Simulated mode only; a person runs sandbox mode (`sandbox-handoff.md`).

## What runs

- **Nine doors** in the backend-for-frontend, no background part. `GET /api/v1/data-quality`, `GET /api/v1/data-quality/lists/{list}`,
  `GET /api/v1/data-quality/records/{type}/{id}`, `POST …/recertify`, `PUT …/steward`, `GET …/steward-candidates`, `GET /api/v1/digest`,
  `GET` and `PUT /api/v1/me/digest-choice`.
- **The weekly notice job is NOT built in this build** (DEC-F031-01 option A). There is no job to start, stop, run again or watch, and no trigger
  named `weekly-digest-notices` is served. No digest notice is sent to anyone; users open the digest page instead. FR-016 and SC-008 are not met
  until the owner decides DEC-F031-01 (see `implementation-notes.md`).
- **The pick-up** (F-009) now also sets an internal person's status (Left) through the internal-people sync. It runs as before.

## Start and look (local system)

1. `npm run start:local` starts every part in simulated mode (no tenant, no internet).
2. Open the web app address it prints. Sign in as a seeded user. A data steward or an S&E lead sees **Data quality** in the menu; a user with a
   business role sees **Digest** and the "Weekly digest" card on **Profile**.
3. Health: the backend answers `GET /health`; a data quality door answers 401 with no token and 403 for a user who may not use it.

## Monitoring (what to read)

- **Backend log, one line per door call**: `{"source":"data-quality-door","operation":…,"outcome":"ok|problem|not_built|failed","requestId":…,"correlationId":…}`.
  The line holds no name, value, record id or digest item. The request id is the same one F-006's access log holds, so a refusal or a restricted
  read is found by its request id.
- **Setting diagnostic line**: `{"diagnostic":"setting_unreadable","key":…,"reason":…,"requestId":…}`, once per key per request. It names the key
  only, never a value. Support acts on it: the setting row in the administration screens (F-034) is missing or not readable text.
- **Store faults** show as 429 (with Retry-After) or 503 on the doors; the screens say what happened and what to do. Nothing is half written.

## Rollback

No data migration, tenant change or cloud resource was added, so rollback is a revert.

1. Revert the F-031 merge commits on the branch (the change requests CR-F031-01 to 11 that were built go with them).
2. `npm run generate` to rebuild synthetic pack 2.30.0 and its seeds (the pack was moved to 2.31.0 by this feature).
3. `npm run start:local` and open Data quality: the menu entry, the page, the record section, the digest page and the profile card are gone;
   the register, interactions and profile pages work as before.
4. The new optional columns and the `srih_digestchoice` table can stay in the store, empty or not: nothing earlier reads them.
5. Check: `npm test -- tests/integration/local-start-simulation.test.ts` passes.

## What a person must do (not done here)

- Decide DEC-F031-01 (notice job: option A as built, or reverse). Until then there is no job to run.
- Run the sandbox checks of `sandbox-handoff.md` in the UST tenant; mock results are early warning, not proof.
