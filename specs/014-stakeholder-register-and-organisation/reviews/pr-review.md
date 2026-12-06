# Independent review: pr gate

Pass: 1

Blocking findings: 4

Reviewed: branch `sdd/F-014` at `566ad11` (wip snapshot 12:27) against its base branch `chore/sdd-factory-setup`
(merge base `12f6da4`): 238 files, about 15,400 lines added. Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md`
(v2.4.0), plus the Implement list of `prompts/author-self-check.md`. The builder appeared to still be running when I reviewed
(uncommitted `implementation-notes.md` and `test-results/` files), so this review covers HEAD only.

**First item (expected staleness, not a finding).** `check_gate.py --feature 014-stakeholder-register-and-organisation --gate G4`
(Observed) reports G3 STALE for `plan.md` and `threat-model.md` only. T002 told the implementer to edit both. The person
re-approves them at this gate. G4 itself is not stale, and I relied on the G2, G3 and G4 approval records.

## Blocking

- **`tasks.md` T016 to T040; the whole feature: the build is 15 of 40 tasks.** Only T001 to T015 are ticked. Nothing in
  `apps/web/src/features/register/` exists: no list, person page, organisation page, forms, owners, tree or archive. The
  only web changes are the shell hooks (`feature-pages.ts`, `route-decision.ts`, `Shell.tsx`). In the backend, the read doors
  in `services/bff/src/api/register-doors.ts` and `services/bff/src/register/*` are T016 work in progress (unticked). None of the 11 write
  doors, the duplicate check, owners, the directory sync of internal people (T031), the hierarchy, archive or confirm is
  built. Approving would pass a feature that does not meet FR-001 to FR-027 and the P1 stories US1 to US3. The branch also does not type-check:
  `tests/unit/register/register-client.test.ts` imports the missing `apps/web/src/features/register/register-client`
  (`implementation-notes.md`, "Verification fix, second attempt"). The builder's own G5 pack and the stop note
  `governance/stops/2026-12-06-014-converge-implement-in-progress.md` both say "do not pass G5 yet".
  Fix: finish T016 to T040 (the G10 decision in `review/convergence-feedback-1.md` item 1 says so), then
  rerun all five checks and resubmit.

- **`data/synthetic/answer-key/register-answer-key.json` vs `tests/unit/register-visible-organisation.test.ts`: the
  "top organisation" has two readings.** The answer-key generator (`data/synthetic/register-answer-key.ts`; T014
  ASSUMPTION) stops "top organisation" at the first ancestor the user may not open. The T015 unit test (ASSUMPTION
  "`visibleTop` follows the spec, not the key") expects `visibleTop` to go past the hidden level to the highest visible
  ancestor. The spec supports both readings:
  - The Terms paragraph and FR-008 say "the highest organisation above it that the user may open, as FR-020 shows the
    hierarchy". FR-020 lifts visible units over hidden ones. With ACT Government visible at the top of every chain, this
    reading would put every same-name pair under one top organisation.
  - Story 2 scenario 9 and SC-002 require **no** warning for a pair whose only shared ancestor is hidden.

  The key is the oracle for every later test (FR-031), so T019 (duplicates) and T026 (tree) would be built against
  contradicting expectations. Fix: a person decides which reading holds (G02: FR-008/Terms vs Story 2 sc. 9). Then align
  `register-answer-key.ts`, regenerate the key, and align `visible-organisation.ts` and its test with the decision.

- **`data/synthetic/seeds/sys-006.json` and `tests/unit/register-pack-items.test.ts:170-187, 224-230`: the people
  counts do not match DEC-F014-15, and the tests narrow what they count.** Counted in the seed (Observed; each item appears
  in two forms):
  - **Organisation records:** 43 (`PACK-ORG`): the 36 register records plus 7 from earlier packs.
  - **External people:** 46: the 40 government-cast people plus 6 F-005 fixtures named "Synth ContactNETG" and so on.
  - **Internal people:** 2 (PACK-PER-007, PACK-PER-008), seeded directly.
  - **Interactions:** 150 `INT-` items plus 10 `PACK-INT`.

  T013 asks for these checks:
  - "the number of external person records equals the size of the government cast (40)";
  - "the records seed holds no internal-person row of its own";
  - the people count reconciling to 40 within 5%.

  The pack as built gives 46 external people, which is 15% over. It also gives 2 internal-person rows. The tests pass only
  because they filter to `isRegisterItem(...)`. The internal-person test checks the reverse of the task: it allows seeded
  internal people as long as they are not register items.

  The register list shows every one of these rows, so users and later tests see 46 people, including 6 placeholder names
  outside the cast. The builder flags the conflict (FR-029 "earlier items stay" vs data-model §2 / DEC-F014-15) as needing
  a decision. That decision has not been made.

  Fix: a person decides. One option is to keep the earlier fixtures and amend DEC-F014-15 and the T013 counts to say so.
  The other is to have F-005's owner remove or relabel them by CR. Then make the tests count the whole pack, as T013
  words them.

- **`tests/unit/register-pack-items.test.ts:224-230` (FR-032 "Local counts reconcile"): this test cannot fail on the
  output.** Problems with this test:
  - The organisation count is taken from the **input** reference file (`organisationReference()`), not from the
    generated records.
  - The 150 interactions in the test's title are not asserted at all.
  - The people count is narrowed as above.

  If the generator dropped every organisation or interaction, this test would still pass. That leaves FR-032 SYN-CHK
  reconciliation with no test that checks the output (independent-review rule: "a test … asserts something that would
  fail if the behaviour were missing"). Fix: count `accounts`, `contacts` and `srih_interactions` rows in the generated
  seed and compare each count with 10, 40 and 150 within 5%, after the decision above.

## Worth fixing

- **Debug tests committed:** `tests/unit/zz-debug-t016.test.ts` and `tests/system/zz-debug-t016.test.ts` say "Temporary
  debug probe … deleted before the task is ticked". They:
  - run in `npm test`;
  - start the whole system;
  - write to `test-results/`;
  - assert nothing.

  The untracked `test-results/*.mjs`, `*.txt` and `*.json` files are debug output of the same kind. Fix: delete them
  before the PR. Check that `test-results/` is ignored.
- **`mocks/record-store/search.ts:19-20`: a change to F-005's records mock outside any CR.** It adds `jobtitle`,
  `srih_branch`, `emailaddress1` and `telephone1` to the searched columns. The builder applied stop-note option A by
  its own ASSUMPTION ("none was decided"). CR-F014-05 part B changes only `record-door-fields.ts`. The change is small,
  respects RS-09/RS-10 and is listed in the notes. But the mock now promises a search that the real store's search set
  must match (cost and vendor, OI-F014-01). Fix: F-005's owner confirms it at this gate, or it becomes a CR.
- **The phone search passes without testing anything.** No work phone is seeded (D-001, an approved F-003 decision). So
  the FR-001 "found by work phone" check in `register-list-search.test.ts` and TS-35's phone check pass trivially
  (`implementation-notes.md` T015 ASSUMPTION). Fix: mark these checks as skipped with the D-001 reason, rather than
  letting them pass. Then add a real check once a fictional range is recorded.
- **The records mock does not refuse a user's write of an internal person.** Only the BFF does (T009 ASSUMPTION). The
  mock's copy (`refusesDirectoryOwnedChange`) is compared in tests but not applied. A mock that skips one of the access
  rules weakens the "early warning" role AGENTS.md gives it. Fix: the person decides item 6 of "For a person" (a CR on
  F-005 RS-06).
- **`implementation-notes.md` "How to read this change" (lines 6-33) and `governance/packs/014-…/G5-pack.md` are
  out of date.** Problems (RD-29, E06 check 7):
  - Both still say "14 of the 40 tasks are done", "the register's doors and pages are not built" and "Nothing was
    committed".
  - Neither mentions the T015 test files or the T016 backend code now in the diff.
  - "Where the run stopped" has an orphan table header (lines 37-39).
  - The progress table holds both a "T015 partial, not ticked" row and a "T015 (done)" row.

  Fix: rewrite both for the final diff.
- **Readability:**
  - `services/bff/src/api/register-doors.ts` is 561 lines and `data/synthetic/register-items.ts` is 341, both above
    RD-04's target of 300 lines per file. Fix: split `register-doors.ts` into read and write handlers when T019 adds
    the writes, or give the reason in the PR (RD-04).
  - `tests/unit/register-pack-items.test.ts:140` (`try { return !holds(); } catch { return true; }`) hides which
    error made a case "missing" (RD-23, RD-26).
- **Commits:**
  - The branch history is driver `wip(F-014): snapshot …` commits, not `T### [FR-###]` commits, one per task (AGENTS.md;
    RD-27). Fix: the person decides how the history is squashed or rewritten at merge.
  - The PR is far above the 400-line target (RD-27). Expected for a feature of 40 tasks, but give the reason in the PR.
- **Traceability:** `check_traceability.py --stage implement` FAILED with 16 requirements without a test (the builder
  Observed it; I did not re-run it). This follows from the unfinished build. Rerun it when T040 is done.
- **Lint, type check and security scan:** the builder recorded lint and type check as passing in one verification
  run, and the type check failing afterwards. The security scan has never been run on this branch. I did not run the checks myself, so as not to
  disturb the running builder. Fix: run all five on the final branch.

## Assumed defaults for the approver

These are builder decisions not stated by an approved source. Approving G5 confirms them, so read them first.

| Item | Default the builder took | Where | My view |
|---|---|---|---|
| Hidden item's sub-path | Stays **refused** (F-010 FR-030), not "not found" as TS-36 / CR-F014-03 say | T011/T012 ASSUMPTION | Keeps a higher-approved behaviour and still never reaches `item_page`; confirm with F-010's owner |
| Work-contact fields on CON-01 | Opt-in `{ workContact: true }`, so F-004/F-009 suites stay unchanged | T004/T008 | Sound, and the most restrictive option |
| Units of Evo-Sim accounts | From the cast plan's seven client units; no new names | T008 | Sound; GEN-012 has been reviewed |
| 36 organisation records | ACT Government + 10 stakeholder organisations + 25 units; the client is left out | T014 | Sound, but see blocking finding 3 on the total |
| Earlier internal people kept | PACK-PER-007/008 stay | T014 | Blocking finding 3 |
| "Top organisation" stops at the first hidden ancestor | In the answer key | T014 | Blocking finding 2 |
| Answer-key outcomes the spec leaves open | Most restrictive (archive of archived refused; Engager naming another refused) | T014 | Sound |
| `$filter` limit 2,000 → 8,000 characters | To allow `In` with 100 ids | T007 | Sound; contract change is additive |
| Audited columns | Name, parent, responsible person, verified, statecode (+ persontype for people) | T007 | Sound; matches CR-F014-01 B |
| Search on four more person columns | Records mock extended (option A) | T016 | Worth fixing above: F-005 owner confirms |
| Organisation people expected list | Worked out from the seed with F-006's `userSeesRecord` | T015 | Acceptable; the key has no such field |

## Checked and found sound

- **Protected files:** the run changed no file under `.github/`, `.claude/`, `prompts/`, `governance/harness|standards|semantics|baseline|decisions|agentic|regulatory|scripts`, `policy/`, nor `AGENTS.md`, `CLAUDE.md` or `.specify/memory/` (`git diff --name-status` against the base branch, Observed).
  - The only run-written files under `governance/` are the packs and stop notes the process asks for.
  - `directory-review-GEN-012.yaml` was committed by the named product owner (`7beb4a1`).
- **No role names in register code:** I grepped for role names in `services/bff/src/register/*` and `services/bff/src/api/register-*.ts` and found none. `register-views.ts:83` gets the owner-change right from `ROLE_RIGHTS` grants (condition `any`), not from a role (TS-28 rule).
- **CR-F014-01 (T003, T007):**
  - The audit call context is made only in `connectors/record-store/testing/audit-call-context.ts`, and the transitive import scan is tested.
  - Outside simulated mode, the audit read and the hierarchy queries return `unavailable` with no store call.
  - A change set is all or none, using the store snapshot.
  - RS-18 and RS-19 are enforced in the mock and documented in `SPEC.md`.
- **CR-F014-04 and CR-F014-06 A (T005, T006, T009, T010):**
  - `directory_owned` refuses create, edit and delete of an internal person for every role.
  - `approve` is granted only to `data_steward` and only on unverified stakeholders.
  - The BFF and mock copies agree, and the F-006 key changes by the expected rows.
- **Contract (T001, T002):** 19 operations, `additionalProperties: false` everywhere, 400/401/403/429/503 with `Problem`, `Idempotency-Key`/`If-Match`. The recursive-schema fix in `tests/helpers/openapi-refs.ts` leaves non-recursive output unchanged and is tested at depth.
- **Test-first evidence:** the first failing runs are recorded as Observed for T001, T003 to T006, T011, T013 and T015.
- **Safety:**
  - Synthetic data only: register emails use `gov-sim.example`, and no phone is seeded (D-001).
  - The Retail canary is not an N2 phrase.
  - No new package; `package.json` adds only the `test:perf:register` script.
  - No new Graph scope; the builder Observed `check_graph_scopes.py` at 0 problems.
  - No region change; the builder Observed `check_residency.py` with 0 region problems.
  - No connector set to `live`.
- **Pack (T014):**
  - 36 register organisation records equal the reference file's 11 + 25.
  - 40 register external people equal the government cast.
  - No client-staff name is a person record (I checked for repeated `fullname` values: each appears only in its two seed forms).
  - Pack version 2.6.0 is pinned consistently, and the F-006/F-009 const pins are covered by CR-F014-07 (convergence feedback 1 item 2).

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | working tree at `566ad11` | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `governance/standards/code-readability-standard.md` | working tree at `566ad11` | not computed |
| `specs/014-stakeholder-register-and-organisation/spec.md`, `tasks.md`, `implementation-notes.md` | working tree at `566ad11` | not computed |
| `data/synthetic/seeds/sys-006.json` | pack 2.6.0 | not computed |
