# Change requests — F-013 Record screens framework

**Ready for review.** CR-F013-01 (F-005 record store sort and one-table search) and CR-F013-02 (F-006 door kind and
problem types) are written in `architecture/` and were accepted at G3. This file records CR-F013-03, accepted in
convergence feedback 1 (`review/convergence-feedback-1.md`, item 2), and CR-F013-04 to CR-F013-06 and the T040 list,
decided in PR feedback 1 (`review/pr-feedback-1.md`). Form: F14 (`governance/templates/F14-change-request.md`).
Labels: **Source** (with id), **Decision**, **Observed**, **Inferred**, **ASSUMPTION**.

---

# Change request CR-F013-03 — pack 2.5.0 in F-006's pins, and F-005's and F-006's tests for F-013's pack additions

- **Raised by** and date: implement run (role B08), stop note `governance/stops/2026-12-04-013-implement-gen-010-review.md`
  items 2 to 4, 2026-12-04.
- **Why**: DEC-F013-05 raises the pack to 2.5.0 (rule D4), DEC-F013-08 adds the setting row `records.listPageSize`, and
  FR-041 adds at least two archived records. Three of F-006's pins name 2.4.0; F-005's T-DM-13 compares the settings rows
  with an exact list; F-006's T-MCK-02 compares the default list (which leaves archived rows out, RS-12) with every row
  of the access answer key.
- **Decision** (approver, date): **accepted** by the product owner as the F-005 and F-006 owner under WVR-001,
  convergence feedback 1 item 2, 2026-12-04. Condition: every other F-005, F-006, F-007, F-008 and F-010 test passes
  unchanged. Item 3 of the same feedback: the access answer key is built from every row, archived ones included.
- **Gates to re-approve**: none beyond F-013's G5 (the changes are the ones the decision lists).

## Changes, before and after

| # | File | Before | After |
|---|---|---|---|
| 1 | `specs/006-access-model/contracts/access-answer-key.schema.json` line 10 | `"packVersion": { "type": "string", "const": "2.4.0", … }` | `"const": "2.5.0"`. The title and the `description` text, which name 2.4.0 as F-006's history, are unchanged. |
| 2 | `tests/unit/generator-access-pack.test.ts` line 16 | `const NEW_PACK_VERSION = "2.4.0";` | `const NEW_PACK_VERSION = "2.5.0";` The `describe` title "pack version 2.4.0" is unchanged (a name, not a pin). |
| 3 | `tests/unit/all-seeds-pack-version.test.ts` line 20 | `expect(currentPackVersion()).toBe("2.4.0");` | `expect(currentPackVersion()).toBe("2.5.0");` |
| 4 | `tests/integration/record-validation-reference.test.ts` (T-DM-13) lines 68 to 70 | The settings compared are every row not in `ACCESS_SETTING_KEYS`. | The settings compared are every row not in `ACCESS_SETTING_KEYS` and not `records.listPageSize`, with a comment naming DEC-F013-08 and this CR. The exact list of F-005's seven settings is unchanged. |
| 5 | `tests/integration/records-mock-access-rules.test.ts` (T-MCK-02) | One test: the default list of each table, for every seeded user, equals `recordVisibility` for every row. | Two tests. (a) The default list equals `recordVisibility` for the rows of `statecode` 0. (b) A list with `$filter=statecode ge 0` (a filter that names the state keeps archived rows, RS-12) equals `recordVisibility` for every row, archived ones included, and the seed holds at least two archived rows. Every visibility and hidden-field assertion is kept. |

## Evidence

- **Observed** 2026-12-04 13:12: `npm test -- tests/integration/records-mock-access-rules.test.ts
  tests/integration/record-validation-reference.test.ts tests/unit/all-seeds-pack-version.test.ts
  tests/unit/generator-access-pack.test.ts tests/contract/access-answer-key.test.ts
  tests/integration/records-seed-version.test.ts tests/integration/local-start-f008.test.ts
  tests/integration/local-start-simulation.test.ts`: 8 files, 48 tests passed.
- The full suite result, which shows the other features' tests pass unchanged, is in `implementation-notes.md`.

---

# Change request CR-F013-04 — Retry-After equal to the time left ends `throttled` (F-002 shared retry rule)

- **Raised by** and date: implement run, T031 (PROPOSAL CR-F013-04 in `implementation-notes.md`), 2026-12-04; recorded
  by T038 after the PR review (B1).
- **Owning feature**: F-002 (connector framework), `connectors/shared/retry.ts`.
- **Why**: a 429 whose Retry-After equals the time left in the call's budget can never reach a retry: waiting it out
  uses the whole budget. Before the change, the call waited the full 30 s and ended `timeout`, which the user saw as "The
  hub could not confirm the change." instead of "The hub is busy right now." (Story 4 scenario 4, FR-025). Observed in
  the T030 e2e log: `listRecords`, outcome `timeout`, 30,002 ms, `retryCount` 0.
- **Decision** (approver, date): **accepted** by the product owner as the F-002 owner under WVR-001, PR feedback 1
  decision 1, 2026-12-04.
- **Gates to re-approve**: none beyond F-013's G5.

| | Before | After |
|---|---|---|
| `connectors/shared/retry.ts` line 95 | `… && options.throttledWhenRetryAfterExceedsBudget && retryAfter > remaining)` | `… && retryAfter >= remaining)`, with the comment "Equal counts too: a wait that uses up all the time left can never reach a retry". |
| Behaviour | Retry-After equal to the time left: waits the whole budget, ends `timeout`. | Ends `throttled` at once with the Retry-After; the caller shows the busy words. Retry-After shorter than the time left: unchanged (waits and retries). |

- **Users of the option** (the only two that set `throttledWhenRetryAfterExceedsBudget`): CON-08
  (`connectors/record-store/record-store-connector.ts`) and the document-store connector
  (`connectors/document-store/document-store-connector.ts`). Both now end `throttled` in the equal case.
- **Evidence**: `tests/unit/retry-budget-boundary.test.ts` (F-013's: the equal case ends `throttled` after one attempt;
  a shorter Retry-After still retries). F-002's, F-005's and F-007's own suites pass unchanged in the full run (see
  "Evidence of this round" at the end of this file).
- **Rollback**: change `>=` back to `>`. What then fails: the equal case of `tests/unit/retry-budget-boundary.test.ts`,
  and the throttled cases of `tests/e2e/framework-form.spec.ts` and `tests/system/framework-form.test.ts` whenever the
  429 comes back within the same millisecond (intermittent). The throttled-save defect would go to F-005.

---

# Change request CR-F013-05 — the search door refuses opinion fields (F-013's own contract)

- **Raised by** and date: PR review B4, 2026-12-04.
- **Owning feature**: F-013, `contracts/records-bff.openapi.yaml` (`SearchRequest.fields`) and
  `services/bff/src/api/record-doors.ts` (`searchRecordsDoor`).
- **Why**: F-006's `searchRecords` logs only the facts it re-reads for each hit ("a hit never counts as opening an
  opinion field"), so an opinion field returned through search was read with no opinion-field access-log entry. That
  breaks FR-032, DC-08, F-006 FR-016 and SC-011.
- **Decision**: **accepted** by the product owner (PR feedback 1 decision 4), the preferred option of the review: no
  change to F-006.
- **Before**: `fields` took any readable field of the table, opinion fields included. **After**: a `fields` list that
  names an opinion field (data class `opinion`: interaction `notes`, `stakeholderViews`, `sentiment`, and the
  assessment fields) is refused 400 naming `fields`, before the store is asked, for every user, including a user who may
  see the field. A screen shows an opinion field through `getRecord`, which logs it.
- **Users**: the list building block's search (`RecordList.tsx`) asks for the list's columns; neither proving list has
  an opinion column, so no screen changes.
- **Evidence**: `tests/system/record-doors.test.ts` "an opinion field asked through search is refused 400 naming
  fields, even for a user who may see it, and nothing is returned" (each of the three interaction opinion fields: 400,
  no `records`, no store call in the records mock's request log). It failed before the change (200 with `notes`).
- **Rollback**: remove the three lines after `checkedFields` in `searchRecordsDoor` and the contract sentence. The
  test above then fails, and B4's gap (an unlogged opinion-field read) is back.

---

# Change request CR-F013-06 — F-005's record-store mapping and contract, and the seeded hidden fields (B3, B7)

- **Raised by** and date: PR review B3 and B7, 2026-12-04.
- **Owning features**: F-005 (`connectors/record-store/mapping.ts`,
  `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml`); F-006
  (`data/synthetic/access-settings-seed.ts`, which makes the access setting rows of the pack, and
  `services/bff/src/access/record-facts.ts`).
- **Decision**: **accepted** by the product owner as the F-005 and F-006 owner under WVR-001 (PR feedback 1 decisions 3
  and 7, which name these changes). The choice of `issue.description` and the unchanged pack version are ASSUMPTIONs
  A-PR1-1 to A-PR1-3 in `implementation-notes.md`, for a person to confirm.
- **Gates to re-approve**: none beyond F-013's G5.

| # | File | Before | After |
|---|---|---|---|
| A1 | `connectors/record-store/mapping.ts` `literalOf` | A lookup value was written unquoted and unchecked; an unknown choice key became `undefined`. | Throws `FieldError` for a lookup value that is not a UUID and a choice value that is not a declared key. Text values are quoted as before. |
| A2 | `connectors/record-store/mapping.ts` (new) | — | `isFilterValueAccepted(table, field, value)`, the same rule, which F-013's list door asks before the store is called (400 `filter`). |
| B1 | F-005's `record-store-webapi.openapi.yaml`, `Issue.srih_description` | `{…, x-data-class: sensitive, x-canonical: description}` | Adds `x-secured: true`. F-006's platform match requires the secured columns to equal `access.hiddenFields`. |
| B2 | `connectors/record-store/mapping.ts` `withoutSecuredNulls` | A null was left out of the reply check only for an opinion (or by-target-field) column. | Also for any column the contract marks `x-secured` (`FieldMapping.isSecured`). Without it the list door answered 503 for a user without the column profile (Observed). |
| B3 | `data/synthetic/access-settings-seed.ts` | `"access.hiddenFields": opinionFields()` | `[...opinionFields(), ...FRAMEWORK_HIDDEN_FIELDS]`, where `FRAMEWORK_HIDDEN_FIELDS = ["issue.description"]` (F-013's `framework-items.ts`). |
| B4 | Generated by `npm run generate` (not edited by hand) | — | `data/synthetic/seeds/sys-006.json` (the setting row), `answer-key/access-answer-key.json` (issue `emptyFields` for users without the profile), `answer-key/framework-answer-key.json` (LIST-issues SEED-USER-005 `maskedFields: ["description"]`; 1 of 10 entries), `answer-key/writing-audit.json`, `generated/pack.json`, `generated/canonical-hashes.json`. `seeds/sys-001.json` is unchanged; the pack stays 2.5.0. |
| C1 | `services/bff/src/access/record-facts.ts` | `opinionFieldsOf` was private. | Exported, for CR-F013-05. No behaviour change. |

- **Users**: every CON-08 caller that filters (`listRecords` with `where`): F-006's reads and F-013's list door. Every
  user without the column profile now sees `issue.description` masked; search no longer looks in it for anyone (F-005
  RS-10 as changed: a hidden field is never searched).
- **Evidence**: `tests/contract/record-filter-values.test.ts` (A1, A2, B2, with the reviewer's `or contains(…)` case),
  `tests/system/record-door-limits.test.ts` (the door's 400 before the store), `tests/unit/framework-answer-key.test.ts`
  and `tests/system/record-doors.test.ts` (B3, B4: masking compared with the key); F-005's and F-006's own suites in the
  full run below.
- **Rollback**: revert A1 to C1 and run `npm run generate`. Then the key has no masked field and the build stops with
  `framework-no-masked-field` (F-013's new `checkKey` rule), so that rule must go too, and B3's injection is open again.

---

# T040 — edits to other features' files, each with its owner's decision

Listed as T040 asks, for each owning feature's decision. **Decision**: the product owner, as the owner of each feature
under WVR-001, accepts every edit below (PR feedback 1 decision 9), on two conditions:

1. Removing the Playwright `webServer` block is accepted only if every feature's e2e suite still starts through
   `global-setup.ts`: the whole e2e suite was run (see "Evidence of this round").
2. The `use-shell-session` `waitFor` widening is **withdrawn**: the original timeout is restored and the cause fixed
   (row 1).

| # | File (owner) | What changed | Why | The owner's own tests |
|---|---|---|---|---|
| 1 | `tests/unit/shell/use-shell-session.test.tsx` (F-010) | The fix-failures run's `{ timeout: 5000 }` is removed (the original `waitFor` is back). `signedIn()` now waits until the shell has added its `focus` listener before a test fires a focus event. No assertion or count changed. | The 1017 ms failure in `verify.log` was a lost focus event: the listener is added in an effect React may run after `hub-content` shows. See "Verification fix" in `implementation-notes.md`. | The file passes 18 of 18, alone and in the full run. |
| 2 | `apps/web/src/app/App.tsx` (F-004, F-010) | Wraps the shell in `RecordsSessionProvider` (the records client over the same sign-in client; a 401 clears its cache as F-004's does); sign-out also calls `clearListViewStates()`. | FR-008, FR-015 (kept list views belong to one session), R-15. | F-004's and F-010's app, sign-in and shell suites, unchanged. |
| 3 | `apps/web/src/features/shell/components/Shell.tsx` (F-010) | Shows the proving pages for a not-found path in simulated mode only, and registers their quick-create entry and slots only while a proving page is shown. | DEC-F013-02 (simulated-only proving pages), A-T027-1; F-010's shell asks for nothing more than `GET /api/me` elsewhere. | F-010's shell unit and e2e suites (`shell-requests` included), unchanged. |
| 4 | `mocks/ring-fence-probe/probe.ts` (F-043, the ring-fence probe) | T017: `runRecordDoorProbe` and `writeRecordDoorReport` run F-013's record doors against a started backend. PR feedback 1 (B8): the command takes `--record-doors <plan>`; without a usable plan it prints `recordDoors=not-tested` and `result=incomplete` and exits 1. The programmatic `recordDoors` option is gone (the plan replaces it). | FR-005, Story 1 scenario 5, NFR-RF-01. | F-043's probe tests and F-007's `tests/security/document-store-ring-fence-probe.test.ts`, unchanged. |
| 5 | `scripts/start-background-simulated.ts` (F-012) | `startSimulatedBackground(options)` starts the service with a given port, CON-09 key and flows address and prints nothing; the old `startBackgroundSimulated` (prints bearers for trying by hand) now calls it. | FR-001, R-02: `npm run start:local` starts the background service too. | `tests/integration/start-background.test.ts` and F-012's suites (moved by T015 as listed under "T015" in `implementation-notes.md`). |
| 6 | `scripts/simulated-access-services.ts` (F-006) | Takes an optional `onDiagnostic` and passes it to CON-08. | FR-033: one request id followed from the backend to the store. | F-006's suites, unchanged. |
| 7 | `services/bff/src/start-backend.ts` (F-004) | Passes `elevation` and `testRoutes` through to `createBackendServer`. | DEC-F013-03 (F-008's routes in the started system); LS-08 (`testRoutes` refused outside a simulated test harness). | F-004's backend start tests, unchanged. |
| 8 | `tests/e2e/playwright.config.ts` (F-004, F-010) | The `webServer` block is removed; `global-setup.ts` starts the whole system, the web app included, through the shared helper. | FR-004: one definition of the started system; a second web server would be a second wiring. | Every e2e spec of every feature, run through `global-setup.ts` (condition 1). |

Edits in this round that belong to other features are in CR-F013-04 (F-002) and CR-F013-06 (F-005, F-006).

## Evidence of this round

All Observed on 2026-12-04 in this worktree, after every change of this round:

- `npm test` (the whole Vitest suite): **585 of 586 files passed**, 5,037 tests passed, 23 skipped, 4 todo. The one
  failed file is F-004's `tests/integration/tls-web-dev-server.test.ts`: "Port 5173 is already in use", before any of
  its 4 tests ran. Run alone afterwards it fails the same way. Neither the test nor `apps/web/vite.config.ts` differs
  from the base (`git diff 8d1e204`), and nothing of this run held the port (the suite had exited).
- `npm run test:e2e`: **not run to completion.** The global setup could not start: `local-start: part=mock-control
  result=failure reason="listen EADDRINUSE: address already in use 127.0.0.1:3000"`. Ports 3000 and 5173 are the
  command's fixed settings ports, so another started system is running on this computer, outside this run. This run did
  not stop it (it is not this run's process). **T040 condition 1 is therefore not yet shown**: a person frees ports
  3000 and 5173 (stop the other `npm run start:local` or e2e run) and runs `npm run test:e2e`.
- `npm run build`, `npm run lint`, `npm run type-check`: pass. `npm run validate`: "Pack validation passed".
