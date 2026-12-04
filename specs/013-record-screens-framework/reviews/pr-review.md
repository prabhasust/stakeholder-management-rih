# Independent review: pr gate

Pass: 1

Blocking findings: 9

Reviewed against E06 (`governance/prompts/reviews/E06-code-review.prompt.md` v2.4.0), the Implement section of
`prompts/author-self-check.md`, `spec.md` (SHA-256 `46d06b2158a4`), the contracts in `contracts/`, and
`governance/standards/code-readability-standard.md`. The diff reviewed is from `a2cbfd3` (the merge-base with
`chore/sdd-factory-setup`, where the run started) to `35fa14e`, plus the working tree. The working tree adds Phase 11
to `tasks.md`, `uat.md` and the G6 pack.

**Gate chain (Observed).** `check_gate.py --gate G3` passes (waiver WVR-001 noted), so I relied on the G0 to G3
records. `check_gate.py --gate G4` fails STALE because `tasks.md` changed after approval. I compared `tasks.md` at the
approval commit (`0d4473b`) with the file now. Apart from ticked boxes, the only change is **Phase 11: Convergence,
T038 to T040**, which the converge stage appended. All three tasks are unticked. The person re-approves `tasks.md` at
this gate. Unlike the expected tick-only staleness, these are open tasks, and findings B1, B2 and B9 below depend on
them.

**Plan documents changed after G3 at the tasks stage** (as `implementation-notes.md` "Plan documents updated" lists):
`plan.md`, `data-model.md`, `research.md`, `contracts/record-door-conventions.md`, `contracts/records-bff.openapi.yaml`,
`contracts/framework-answer-key.schema.json`, `test-strategy.md`, `architecture/ADR-F013-01`,
`architecture/CR-F013-02`, the `spec.md` Q2 bullet, and `docs/architecture/architecture.md` §9 (T032).
`check_gate.py --gate G3` passes today (Observed).

Method: three read-only reviewer subagents covered the backend doors, the web building blocks, and the start path,
pack and tests. I re-read the code for every blocking finding below (marked **verified**). Findings I did not re-read
are marked **(reported)**. I re-ran no test suite. Test results are as the G6 pack reports them (Observed by the
builder, not by this review).

## Blocking

- **B1. `connectors/shared/retry.ts:94-95`.** F-002's shared throttling rule changed from `retryAfter > remaining` to
  `>=` with no change request (PROPOSAL CR-F013-04). The change also alters the document-store connector, the other
  user of `throttledWhenRetryAfterExceedsBudget`: when Retry-After equals the time left, the call now ends `throttled`
  instead of `timeout`. FR-031 and constitution P3 require a change request on the owning feature's contract. T038 is
  open. **Verified.**
  Fix: do T038. File CR-F013-04 in `change-requests.md` with the before and after, the users of the option, the
  evidence and the rollback. The F-002 owner decides before merge. If rejected, revert the line and send the throttled
  save defect to F-005.
- **B2. `apps/web/src/shared/records/RecordList.tsx`.** Pressing Ctrl+K on a list page shows no palette entries.
  FR-044 and Story 3 scenario 10 say "a list or record page"; only `RecordPage.tsx` registers entries. T039 is open.
  **Verified** (no `useRegisterPaletteEntries` in `RecordList.tsx`).
  Fix: do T039, test first. Product owner: confirm T039's reading of "Go to record" on a list (G6 pack Q3).
- **B3. `connectors/record-store/mapping.ts:339-343` with `services/bff/src/api/record-doors.ts:144-146`.** User text
  is injected into the store's `$filter`. `literalOf` returns a lookup value unquoted and unchecked:
  `if (typeof value === "string" && !mapping.isLookup && !ID_PATTERN.test(value)) return '…'; return String(value);`.
  The list door checks only the length (1 to 100). `category` is a lookup (`_srih_category_value`, F-005 web API
  contract lines 718 and 788) and is offered as a filter on `issue` and `risk` (`record-door-fields.ts:30, 55`). So
  `filter[category]=<uuid> or contains(<column>,'x')` reaches the store as query syntax. That contradicts the contract
  ("values are compared as plain text", RDC-03, FR-012, FR-030). It can also reveal the content of a masked column on
  records the caller may see. The returned rows are still masked, but which rows match tells the caller something. A
  choice-field filter with an unknown key turns into the literal `undefined`: `keys.indexOf` returns -1.
  **Verified.**
  Fix: in the door, accept a lookup filter value only if it matches the UUID pattern, and a choice filter only if it is
  a declared key. Refuse anything else as 400 `filter`. Make `literalOf` throw on a lookup value that is not a UUID
  and on an unknown choice key. Add contract tests for both.
- **B4. `services/bff/src/api/record-doors.ts:348, 367-370` with `services/bff/src/access/access-reads.ts:102-106`.**
  Opinion fields read through search are not logged. The search door returns whatever `fields` the caller names
  (`checkedFields` allows any readable field, including interaction's `notes`, `stakeholderViews` and `sentiment`).
  F-006's `searchRecords` logs only rows it re-read with `factFieldsOf`, and says so: "a hit never counts as opening
  an opinion field". A caller who may see an opinion field therefore reads it through search with no opinion-field log
  entry. That breaks FR-032 ("one access-log entry per request for … opinion-field reads"), DC-08, F-006 FR-016 and
  SC-011. **Verified.**
  Fix, preferred because it needs no change to F-006: refuse opinion fields in the search door's `fields` (400
  `fields`), and state this in `records-bff.openapi.yaml` through a change request on F-013's own contract.
  Alternative: pass the returned hit fields to `logReturnedRows` through a change request on F-006. Add a test either
  way.
- **B5. `apps/web/src/features/framework-proving/ProvingRecordPage.tsx:116-124`.** The status bar keeps saying "Saved"
  after a later save fails. `saved()` sets `saveStatus` to "Saved", and only the **Edit** action clears it. After one
  successful in-place save, a second in-place save that fails (busy, timed out) shows its failure alert while the
  status bar's live region still reads "Saved". FR-025 and Story 4 scenarios 4, 5 and 10 say the user is never told a
  change was saved unless it was. This page is the pattern F-014 will copy. **Verified.**
  Fix: clear the save status when any save starts: have `RecordForm` and `InPlaceField` report the start, or let
  `useSave` own the indicator. Add an e2e step: save successfully, then save in throttled mode, then expect no "Saved".
- **B6. `scripts/local-system/start-system.ts:152-157`.** A part that starts but fails its readiness check is left
  running. `startPart` awaits `part.start()` and then `started.ready()`. If `ready()` throws, the part never reaches
  `started`, so `stopAll()` never stops it. FR-002 and Story 1 scenario 3 require stopping the parts it started. The
  failure test only covers a failure inside `start()`. **Verified.**
  Fix: on a `ready()` failure, stop that part before rethrowing. Add a test with a part whose `ready()` rejects, and
  check its port is free afterwards.
- **B7. `data/synthetic/framework-answer-key.ts:89-104, 170` and `data/synthetic/answer-key/framework-answer-key.json`.**
  The answer key holds no masked field. I counted the generated key: 2 lists (`LIST-issues`, `LIST-commitments`), 10
  user entries, and `"maskedFields":[]` in all 10. The proving tables have no column hidden from any seeded user, so
  SEED-USER-005 (`holdsColumnProfile: false`) masks nothing. FR-040 ("the fields masked for that user on each
  record"), FR-041 (one user without the column profile for a masked field), FR-042 and SC-003 are therefore not met,
  even though tests pass. The masking tests compare with hand-typed values on another table
  (`tests/system/record-doors.test.ts:159`, `toEqual(["notes", "sentiment"])`), and
  `tests/helpers/framework-key.ts:41` `userWithMaskedFields` always returns `undefined`. The brief says test data is
  never written by hand. **Verified** (counted).
  Fix: prove a list over a table with a column some seeded user cannot see (for example interaction), or add a masked
  column to a proving table through the generator. Add a `checkKey` rule that at least one entry has non-empty
  `maskedFields`. Make the masking tests (TS-19 and Story 3 scenario 2) compare with the key.
- **B8. `mocks/ring-fence-probe/probe.ts:275-282`.** The access probe as a person runs it skips the record doors and
  still reports pass. "the plain command has none to ask": `recordDoors` runs only when a test passes it, and the
  result line simply leaves the part out. FR-005 and Story 1 scenario 5 say the probe runs every record door the
  started system serves. A silent omission that still reports pass weakens the ring-fence control (NFR-RF-01).
  **Verified.**
  Fix: let the command target a started system (address and token from the helper's output) and run the record doors.
  Where it cannot, report `recordDoors=not-tested` and return a non-zero exit, never a plain pass.
- **B9. `specs/013-record-screens-framework/tasks.md` T040, and the files it names.** Eight edits to other features'
  files have no change request and no owner decision: `tests/unit/shell/use-shell-session.test.tsx` (F-010; the
  `waitFor` timeout raised to 5 s), `apps/web/src/app/App.tsx`, `apps/web/src/features/shell/components/Shell.tsx`,
  `mocks/ring-fence-probe/probe.ts`, `scripts/start-background-simulated.ts`, `scripts/simulated-access-services.ts`,
  `services/bff/src/start-backend.ts`, and `tests/e2e/playwright.config.ts` (the `webServer` block removed, which
  changes how every feature's e2e suite starts). AGENTS.md and the tasks rules allow edits to another feature's files
  only as a change request allows. Approving now would leave undecided something the owners must decide. **Verified**
  (diff read).
  Fix: do T040, then each owner accepts or rejects.

## Worth fixing

- **W1. `apps/web/src/shared/records/RecordForm.tsx:75-88`, `useSave.ts:80-83`.** After a failed single-call save
  there is no **Try again**. Pressing Save again starts a new action with a new `crypto.randomUUID()` key, so the
  user's retry after "could not confirm" can apply twice (FR-024). Offer Try again through `tryAgain()`, or reuse the
  key while the values are unchanged. (reported)
- **W2. `useSave.ts:89`.** Multi-call **Try again** resends with the original key. If the backend kept a failure reply
  (conflict, bad data), repeating can never succeed, and the multi-call view has no **Reload** for a conflict (FR-026,
  FR-027). Offer Try again only for kinds where a repeat can help. (reported; depends on what the door keeps)
- **W3. `RecordList.tsx:278-282`.** A masked name column shows the link text "Open record", not "Hidden" with the lock
  (FR-019). Render `MaskedValue` with the link. **Verified.**
- **W4. `RecordList.tsx:123-124`.** The list sends `sort: view.sort?.field`, which is undefined until the user sorts,
  while the screen states `defaultSort`. Today the backend's per-table default matches
  (`record-doors.ts:166-167`), but the two definitions can drift. Send `view.sort ?? defaultSort` (FR-010, P3).
  **Verified.**
- **W5. `RecordPage.tsx:152-155`, `CommandPalette.tsx`.** "Go to record" focuses the heading while the modal is open,
  and closing the modal then moves focus back. The palette key leaves out `record.version`, so after a reload a
  palette action can run with a stale version (FR-044 "same code as its button", FR-038). (reported)
- **W6. `RecordList.tsx:75-78, 148`.** Duplicates are removed within a page only, and "Showing x to y" is worked out
  from the page number, so after a duplicate is removed the range miscounts (FR-009). (reported)
- **W7. `RecordPage.tsx:116-119`.** If the reload after a conflict fails, the page becomes `ErrorState` and the typed
  values are lost (FR-025, FR-026). (reported)
- **W8. `services/bff/src/api/record-doors.ts`.** The file is 375 lines (RD-04). `checkedListInput` has about 16
  branches (RD-03, RD-06). Side-effect filters at line 269 and in `RecordList.tsx:77`, plus nested ternaries (RD-08).
  `RecordList.tsx` is 358 lines (RD-04). Split each into smaller modules. (reported)
- **W9. `record-doors.ts:225-228`.** A failed page-size settings read silently becomes 25, with no diagnostic (RD-23).
  (reported)
- **W10. `mocks/ring-fence-probe/door-registry.ts:108`.** The probe reads page 1 only of the list door. Follow
  `nextCursor` up to a cap (FR-005). (reported)
- **W11. `tests/system/door-inventory.test.ts:107-112`.** Any declared status counts as wired, including 400 from a
  placeholder `{}` body and 401 or 403. So "as a seeded user allowed to use it" (FR-003) is not checked, and there is
  no negative control showing an unwired door is named. Fail on 401 and 403, send example bodies, and add a test with
  an unwired route. (reported)
- **W12. `scripts/local-system/start-system.ts:205`.** The 5-minute limit is checked only after each step, so a part
  that hangs never fails (FR-001). Race each step against the time left. **Verified.**
- **W13. `tests/system/access-probe-records.test.ts:45`.** `toBeLessThanOrEqual(1)` accepts a failing probe exit.
  Expect 0, or state why 1 is accepted (FR-005). (reported)
- **W14. `tests/system/record-doors.test.ts:210, 221`.** The search access-log assertion sits inside an `if` and can
  silently not run. The refusal check tests only that the id is absent, not that the value is. Make both
  unconditional (SC-011). (reported)
- **W15. `tests/unit/start-helper-guard.test.ts:10` and `scripts/start-local.ts:422`.** `startLocalMocks` is not in
  the guard and is still used by `records-mock-start` and `documents-mock-start`. `startLocalSuite`, a second
  hand-written wiring, is still kept with no callers (FR-004 "one definition"). (reported)
- **W16. `tests/security/proving-door-boundary.test.ts:33`.** The import scan leaves out `scripts/local-system/**` and
  `mocks/**`, which the command actually runs (FR-028). `answer-key-not-loaded.test.ts:35, 66` traces a lone records
  mock, not `startSystem()`, and leaves out `scripts/` (FR-042, Story 8 scenario 4). (reported)
- **W17. Pack coverage.** No user in the key is at General clearance only, so FR-041's "each sensitivity clearance"
  is met only by a seeded user outside the key. `usedBy` names 6 test ids, but the key is read by 13 test files
  (FR-040). The maximum-length name (organisation 201, 200 characters) is in no proving list, so it is not shown
  through a building block. (reported; counts as above)
- **W18. Test data typed by hand.** `tests/unit/records/components.test.tsx:27-28` says it uses "the pack's
  markup-looking record title" but types its own string. No e2e shows pack issue 1203 through the started system.
  `tests/e2e/framework-list.spec.ts:250` falls back to a hand-typed keyword, and lines 173-175 claim "for each user"
  but run one user (FR-037, FR-042, SC-003). (reported)
- **W19. `tests/helpers/started-system.ts:130`.** It sets `process.env.SRIH_TEST_HARNESS` and never restores it.
  (reported)
- **W20. P10 gaps the code-gate approver must accept or send back** (from `implementation-notes.md`, restated in the
  G6 pack §4):
  - T007's failing run is Inferred.
  - T020's failing run was seen only by a delegate.
  - At T024 to T026 and T030 the code was drafted before the tests.
  - `tests/unit/f013-carried-requirements.test.ts` was never seen failing, and it checks release-note text, not
    behaviour. Do not count it as coverage for any FR.
- **W21. `implementation-notes.md` "How to read this change".** It says "All 37 tasks". Update it when T038 to T040
  land (E06 check 7).
- **W22. Not run here.** gitleaks and Spectral are not installed. The Edge e2e run and the sandbox hand-off are for a
  person (listed in the G5 pack §5). They remain conditions on merge.

## Assumed defaults for the approver

The spec's Q1 to Q5 defaults were confirmed at G2 and are no longer assumed. These implement-stage defaults still
await a person. None contradicts an approved source.

| ID | Default taken | Owner |
|---|---|---|
| A-T011-1 | One mock control: F-043's loopback HTTP server | Architect |
| A-T013-1 | F-008's privileged-access port fails closed in the started system | Architect |
| A-T019-1 | A search hit carries an empty `version`; the record is re-read through getRecord before any change | Architect |
| A-T027-1 | Proving pages are registered by `Shell.tsx` only in simulated mode | Tech lead |
| OI-F013-01 | Record-store sort rule and collation are checked against Dataverse in sandbox | Architect |
| OI-F013-04 | The hosted cursor key comes from F-011; the doors fail closed (503) until it is supplied | F-011 |

## Checked and found sound

- **Human-owned files.** Comparing with both the run start (`a2cbfd3`) and the base branch, the run changed only this
  feature's packs, stop notes and the person-written G2 to G4 approvals. `directory-review-GEN-010.yaml` differs only
  from the run start, not from the base branch, so it is not the run's. No change under `AGENTS.md`, `CLAUDE.md`,
  `.github/`, `.claude/`, `prompts/`, `policy/` or the constitution.
- **CR-F013-01 to 03.** The F-005 and F-006 contract edits (`record-store-port.md`,
  `record-store-webapi.openapi.yaml`, `access-bff.openapi.yaml`, `access-answer-key.schema.json`) are named by the
  accepted change requests.
- **Read doors** (`record-doors.ts`, `access-reads.ts`):
  - Every door runs F-006's read sequence: role step, then the store call as the user, then `canSee` and masking,
    then `logReturnedRows`. The door adds no second logging path, and `log_unavailable` fails closed with 503.
  - A refused record and a missing record give the same 404.
  - `scope` and `owningTeam` are never returned.
  - Hidden sort and filter are refused before the store call.
  - Search count is the visible hits only, and the cursor is dropped when a hit was hidden.
  - The cursor is HMAC-SHA-256 bound to the caller's query and compared in constant time.
  - Every input limit matches `records-bff.openapi.yaml`: page size 1 to 100, keyword 1 to 100, 1 to 30 fields, at
    most 5 filters, cursor at most 2,048 characters, search cursor at most 10,000. Unknown properties are refused.
  - Error replies carry a fixed title and the request id, and no internal detail.
- **Web building blocks:**
  - Every user-facing sentence in Stories 2, 3, 4 and 6 matches the spec word for word (`problem-messages.ts`,
    `MaskedValue.tsx`, `ListPager.tsx`, `NotFoundRecord.tsx`).
  - Messages are chosen by problem type, not by title.
  - Double submit is blocked by a ref and a disabled "Saving" control.
  - The automatic resend after a dropped connection reuses the idempotency key.
  - List view state lives in memory only, and the keyword travels in a POST body. Nothing goes to the address bar or
    to browser storage.
  - There is no `dangerouslySetInnerHTML`.
  - Dates show as "27 Nov 2026" in Australia/Sydney time.
  - Quick create is hidden when nothing is registered or allowed.
  - After a page change, focus moves to the heading and the range is announced.
  - Only same-origin `/api/` calls, and no secret in browser code.
- **Start path:**
  - There is one `systemDefinition()`, used by both `npm run start:local` and `startSystem()`.
  - Live mode is refused before any part starts.
  - Each part gets a free port, and two runs at once do not collide.
  - Reset returns every mock to its seed without a restart.
  - A failure inside `start()` is named, the ports are freed, and the exit is 1 with no ready line.
  - The excluded contracts in `served-contracts.ts` each have a reason, and TS-06 fails on any unlisted contract.
  - The test-only write door needs simulated mode plus the harness marker, and `/api/test/` answers 404 in the
    command's system.
- **Pack, counts verified for the reviewer:**
  - At 25 per page, two users see more than 100 issues: 105 and 118 records, reaching page 5.
  - Users in two scopes.
  - 2 archived records.
  - 1 markup-looking record.
  - 1 name at the 200-character maximum.
  - 5 planned terms, 3 of which match only records hidden from a named user.
  - Byte-identical regeneration is tested.
  - Addresses use `.invalid`, and no real names or domains appear.
  - Missing from this list: masked fields (B7).
- **No secret in output.** The control credential is written to a 0600 file, and TS-01 checks the output for tokens.
  No connector is set to live. No Graph scope was added, and no region outside Australia (G6 pack: residency and
  graph-scope checks passed).
