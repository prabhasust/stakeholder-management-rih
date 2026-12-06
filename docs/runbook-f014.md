# Run book — F-014 stakeholder register and organisation structure

**Ready for review.** For a developer, tester or operator, in simulated mode only. No tenant, no internet, no deploy.
Source: `specs/014-stakeholder-register-and-organisation/` (spec, plan, `contracts/`, `quickstart.md`) and the code under
`services/bff/src/api/register-*.ts`, `services/bff/src/register/` and
`services/bff/src/directory-access/internal-people-sync.ts`.

## 1. Start it

```sh
npm run start:local
```

The register doors, the register screens and the internal-people sync start with everything else (F-013's run book,
section 1). The register is at `/stakeholders` in the web app. Every register door is under `/api/v1/register/`.

## 2. The internal-people sync

Directory people who hold a hub group are kept as internal people in the register (FR-023, ADR-F014-03). The sync is
the only writer of an internal person; a user who tries to change one is refused (403 `not_allowed`).

**When it runs.** After each successful directory pick-up (F-009), and on demand. The first pick-up when the system
starts does not start it. It writes only people whose account is enabled and who hold a hub group, so a leaver is not
written again.

**Run it now (simulated mode).** The engine job trigger `internal-people-sync` runs it at once, the same way the
trigger `directory-pickup` runs the pick-up (F-009's run book). A test does the same with
`system.runInternalPeopleSync()` (`tests/helpers/started-system.ts`). **Run:**

```sh
npm test -- tests/system/internal-people-sync.test.ts
```

**Read the result.** The backend writes one line per run, counts and categories only. It never carries a name, an id or
an email address:

| Line | Meaning |
|---|---|
| `internal-people-sync: {"event":"internal_people_sync.succeeded","written":<n>,"failed":<m>}` | the run finished; `n` people were written, `m` were not (each is tried again at the next run) |
| `internal-people-sync: {"event":"internal_people_sync.failed","category":"<category>"}` | the directory could not be read; nothing was written; internal people keep their last values |

**If it keeps failing.** Check the directory first (in simulation, the identity mock and its fault mode), then the
pick-up (F-009's run book, section on the pick-up). A `forbidden` category outside simulation points at the
directory-sync security role (OI-F014-04), which a person checks in sandbox mode.

## 3. When the store is the real one (OI-F014-01)

Until a person confirms OI-F014-01 (the vendor's hierarchy query returns only what the user may see), outside
simulated mode the connector refuses the hierarchy queries and answers **503** on every door that calls them: the
organisation tree, the duplicate check, the organisation page (roll-up), the organisation's people list and the list's
organisation filter. This is on purpose (plan feedback 2, item 3). In simulated mode all of them work.

## 4. Reference values

The hub administrator adds a value to, or retires one from, the five lists (stakeholder group, role, classification,
organisation type, organisation status) through `addReferenceValue` and `changeReferenceValue`. A new value is offered
at once on the next read; no release is needed (FR-026). A retired value is no longer offered for a new choice and is
refused on a create or change that names it (`retired_value`), and every record that holds it keeps showing it. A value
is retired for good; no door brings it back.

## 5. Monitoring and support by request id

Every register reply carries `X-Request-Id`; an error body carries `requestId`. To follow one request, search the
backend's lines and F-006's access log for that id. A refused change is in F-006's access log with its reason; a
refused read of a hidden record is the same 404 as a missing one on purpose, so the log is the only place to tell them
apart.

## 6. Check it works

```sh
npm test -- register internal-people
npm test -- tests/security
npm run test:e2e -- tests/e2e/register-accessibility.spec.ts
npm run test:perf:register
```

The door inventory (`tests/system/register-door-inventory.test.ts`) fails naming any of the 19 register operations that
is unwired, and any register route the contract does not declare.

## 7. Rollback

Revert the F-014 merge commits, with the six change requests (CR-F014-01 to CR-F014-06), then rebuild the synthetic
pack 2.5.0 and its seeds:

```sh
npm run generate
```

There is **no data migration, no cloud resource and no tenant change** to undo. The four new organisation fields are
optional, so older records read as before.
