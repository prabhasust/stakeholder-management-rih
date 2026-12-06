# Independent review: pr gate

Pass: 2

Blocking findings: 1

Reviewed against E06 (`governance/prompts/reviews/E06-code-review.prompt.md` v2.4.0), the person's G10 decision
`review/pr-feedback-1.md`, and pass 1 of this review. Scope: the changes since pass 1 (`35fa14e`), which are commit
`36594a6` plus the working tree. The base merge `f625948` (F-009) is the coordinator's, so it is not reviewed as the
run's work.

**Gate chain (Observed: `check_gate.py --gate G4`, run in this pass).**
- **G3 STALE** on `contracts/records-bff.openapi.yaml`. The change is the `filter` description (B3) and the
  `SearchRequest.fields` description (CR-F013-05). Both were ordered by PR feedback 1 decisions 3 and 4. The person
  re-approves the file at this gate.
- **G4 STALE** on `tasks.md`. Since pass 1 the only change is the T038 to T040 ticks. Phase 11 itself was listed in
  pass 1.
- **Another feature's approved contract changed**: F-005's `record-store-webapi.openapi.yaml` (`x-secured` on
  `Issue.srih_description`), under CR-F013-06, accepted by decision 7. The F-005 owner should be aware that F-005's
  approval record may now read STALE.

**Evidence status.**
- I read the code for every item below.
- I could not run any test suite in this pass: the command was refused in this session. Test results are as the
  builder reports them in `implementation-notes.md` (Observed by the builder, not by this review).

## Earlier findings

| Pass 1 | Status | What I checked |
|---|---|---|
| B1 / T038 | Fixed | CR-F013-04 is in `change-requests.md` with before and after, both users, evidence and rollback. It is recorded as accepted by decision 1. |
| B2 / T039 | Fixed (code). The e2e step is not run (see the blocking finding) | `RecordList.tsx:186-193` registers a "Go to record" entry for each record on the shown page. The key changes with the page. `openRecord` → `navigate(recordPath(id))`. Unit test in `record-registries.test.tsx`. |
| B3 | Fixed | In `connectors/record-store/mapping.ts:351-369`: `acceptsValue` takes only a UUID for a lookup and only a declared key for a choice, and `literalOf` throws otherwise. The door asks `isFilterValueAccepted` before the store (`record-doors.ts:147`). The mapping merges the read column and the `@odata.bind` column into one `FieldMapping`, so `isLookup` holds for `category` when it is filtered. `tests/contract/record-filter-values.test.ts` has the `or contains(…)` case, a quote, a key in the wrong case and an unknown key. The contract text is updated (`records-bff.openapi.yaml:44-45`). |
| B4 | Fixed | `record-doors.ts:352-355` refuses any opinion field in search `fields` with 400 `fields`, before the store is asked. `opinionFieldsOf` reads the canonical model, so this is not a hand-typed list. The contract is updated (`:278-280`), and CR-F013-05 is recorded. |
| B5 | Fixed (code and unit). The e2e step is not run | `useSave` clears the indicator at the start of `runCalls` and shows "Saved" only when every call was saved. `ProvingRecordPage` no longer sets "Saved" itself. `use-save.test.tsx:40-44` checks the sequence `["", "Saved", ""]`. The e2e step `framework-form.spec.ts:372-388` exists. |
| B6 | Fixed | `startPart` (`start-system.ts:171-181`) stops the part when `ready()` rejects. Tested in `tests/unit/start-steps.test.ts:47`. A new gap is in the W12 path (N1 below). |
| B7 | Fixed | I counted the generated `framework-answer-key.json`: 10 entries, 1 with `"maskedFields":["description"]`, 9 with `[]`. A `checkKey` rule `framework-no-masked-field` is added (`framework-answer-key.ts:210`). `userWithMaskedFields` now returns the key's user or throws (`tests/helpers/framework-key.ts:44-48`). `record-doors.test.ts:171-182` compares with `entry.maskedFields`. Line 198 still types `["notes","sentiment"]`, but that line is the interaction opinion case (B4), not proving-list masking. |
| B8 | Fixed | `probe.ts:284-344`. With no plan, or when the plan's backend does not answer, the probe prints `recordDoors=not-tested` and `result=incomplete` and exits 1. A plain `npm run probe` already ended `incomplete` before (F-007 G6 pack, line 93), so other features lose nothing. |
| B9 / T040 | **Not closed** | All 8 edits are listed with the owner's decision. Decision 9's condition 2 is met: the 5 s timeout is removed and `signedIn()` waits for the `focus` listener. Decision 9's **condition 1 is not shown**: the e2e suite did not run. This is the blocking finding below. |
| W1, W3, W12, W13, W14, W21 | Fixed | W1: `keyFor` in `useSave.ts`. W3: `NameCell` renders `MaskedValue`. W12: `withinTime`. W13: `access-probe-records.test.ts` expects 0. W14: the assertions are unconditional. W21: the "How to read" note now says "All 40 tasks" and has a section for these fixes. |
| W2, W4 to W11, W15 to W20, W22 | Carried to G7 by decision 10 | Not re-raised. |

## Blocking

- **`specs/013-record-screens-framework/implementation-notes.md` "Checks after every change of this round", and
  `change-requests.md` "Evidence of this round".** The e2e suite was not run. Global setup failed with
  `EADDRINUSE 127.0.0.1:3000`, and `tests/integration/tls-web-dev-server.test.ts` failed with "Port 5173 is already in
  use". Three things that PR feedback 1 made conditions of this round are therefore unproven:
  1. **Decision 9, condition 1.** The person accepted the removal of Playwright's `webServer` block "only if every
     feature's e2e suite still starts through global-setup (run them)". That acceptance is still undecided, and the
     removal changes how every feature's e2e suite starts.
  2. **The opening instruction** ("then rerun build, test, lint, type-check and the e2e suite").
  3. **The new e2e proofs this round relies on** were never seen to fail or pass:
     - B5: `framework-form.spec.ts:372`
     - T039: TS-21 in `framework-list.spec.ts`
     - B7: TS-19 in `framework-record-page.spec.ts`, which compares with the key

  The builder says another started system held the ports. I could not check that (the `lsof` call was refused).

  Fix: a person frees ports 3000 and 5173 (`lsof -i :3000 -i :5173`), then runs `npm run test:e2e` and
  `npx vitest run tests/integration/tls-web-dev-server.test.ts`.
  - If any feature's e2e suite fails to start through `global-setup.ts`, the `webServer` removal does not stand, under
    decision 9.
  - If all pass, this finding closes with no code change.

## Worth fixing

- **N1. `scripts/local-system/start-system.ts:206-222`.** If a part's `start()` resolves but its `ready()` never
  settles, the part is left running when the time limit fires.
  - On `OUT_OF_TIME`, the code stops parts with `start.then((part) => part.stop())`. But `startPart` is still awaiting
    `ready()`, so that promise never resolves and `stop()` never runs.
  - The doc comment ("A part still starting when the time runs out is stopped as soon as it has started") is not true
    in this case.
  - The test at `tests/unit/start-steps.test.ts:72-84` covers only a `start()` that hangs.
  - This is better than before (the start used to hang for ever), but FR-002 says to stop every part that started.

  Fix: put each part's readiness wait inside the race. For example, have `startPart` record the started part before
  `ready()` so the time-out path can stop it. Add a test whose `ready()` never settles and check that the port is free.
- **N2. `test-results/contrast-report-e2e-profile.json` (deleted) and `test-results/.last-run.json` (modified) in the
  working tree.** These are left over from the aborted e2e run and are not part of any task.

  Fix: restore them before the snapshot, or regenerate them with the e2e run above. Do not commit the deletion.
- **N3. `apps/web/src/shared/records/useSave.ts:12`.** The comment says `save-indicator.tsx`, but the file is
  `save-indicator.ts` (RD comments must be accurate).
- **N4. `tests/helpers/started-system.ts:202-215`.**
  - The record-door plan covers only `lists[0]` (issues). The commitment table, the other proving table, is never
    probed (FR-005, "every record door"; NFR-RF-01).
  - The plan file holds seeded users' bearer tokens. It is written to a new temp folder with mode 0600 and is never
    removed when the system stops. These are simulated-mock tokens, so the risk is low.

  Fix: add one target per proving list, and remove the plan folder in `stop()`.
- **N5. ADVISORY. `tests/unit/shell/use-shell-session.test.tsx:113-120`.** The new wait accepts any `focus` listener on
  `window`, not just the shell's. If another component adds one first, the original race can come back silently.
  Asserting on the shell hook's handler, or using fake timers as decision 9 suggested, would be exact.
- **N6. The probe against `npm run start:local`** (ASSUMPTION A-PR1-6). Only the test helper can write a plan, so a
  person running the plain command always gets `incomplete`. This matches decision 8's "where it cannot", but the
  runbook should say plainly that the record doors are proven only through the helper.

## Assumed defaults for the approver

These are new in this round. All are recorded in `implementation-notes.md`. None contradicts an approved source. The
earlier defaults (A-T011-1, A-T013-1, A-T019-1, A-T027-1, OI-F013-01, OI-F013-04) still stand from pass 1.

| ID | Default taken | Why it needs a person |
|---|---|---|
| A-PR1-1 | B7 is met by hiding the existing `issue.description` column from users without the column profile, instead of adding a new column as decision 7 worded it. | Side effect: keyword search no longer looks in issue descriptions for any user in the simulated pack (F-005 RS-10 as changed). |
| A-PR1-2 | The pack stays at 2.5.0 even though `sys-006.json`, both answer keys, `pack.json` and `canonical-hashes.json` changed. | The synthetic-data owner decides whether any seed change needs a minor version. No governance record pins these hashes (checked). |
| A-PR1-3 | F-005's contract marks `Issue.srih_description` `x-secured: true`, and CON-08 skips null secured columns in the reply check. | Another feature's approved contract changed. |
| A-PR1-4 | The choice-filter rule is proved at CON-08 only, because no door offers a choice filter today. | — |
| A-PR1-5 | A masked name reads "Go to record: Hidden" in the palette. | — |
| A-PR1-6 | Only the test helper writes the probe plan. | See N6. |
| A-PR1-7 | Save again reuses a call's key only after that call failed and the value is unchanged. | The proving door keeps only successes. |

## Checked and found sound

- **Human-owned files.** Since pass 1, the only changes under `governance/` are the F-009 merge files and this
  feature's `G6-pack.md`. `integration-catalogue.yaml` and `constitution/amendment-notes.md` do not differ from the
  merged base parent (`8d1e204`), so they are not the run's changes. Nothing changed under `AGENTS.md`, `CLAUDE.md`,
  `.github/`, `.claude/`, `prompts/` or `policy/`.
- **Scope.** Every file changed since pass 1 maps to an item of PR feedback 1 or to a generated file named in
  CR-F013-06. There is no unrequested feature. The generated data files change by one line each and were produced by
  `npm run generate`, as the notes say.
- **Injection fix.**
  - Text filter values are still quoted, with an inner quote doubled (`record-filter-values.test.ts`).
  - A plain text value that matches the UUID pattern is written unquoted, which is safe: a UUID carries no query
    syntax.
- **Opinion fields.** The list and get doors still log opinion-field reads through `logReturnedRows`. Search now
  cannot return one, so there is no unlogged path left for FR-032 or DC-08.
- **Probe.** Exit 0 only on a full pass. A leak in any door fails the run. With no plan or no answering backend the
  record doors are `not-tested`, never a pass.
- **E06 check 6.** No secret in browser code. No Graph scope added. No region outside Australia. No connector set to
  live. Fixture addresses and names are synthetic.
- **E06 check 7.** The "How to read this change" note in `implementation-notes.md` matches the diff of this round, item
  by item.
