# Independent review: pr gate

Blocking findings: 0

Pass: 2. Reviewer: independent run (not the builder). Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md`
v2.4.0. Branch `sdd/F-009` at `d356e81`, plus the uncommitted working tree (`implementation-notes.md`, `handoff.md`,
`review/impact.md`, `docs/runbook-f009.md`, `test-results/**`). I compared it with pass 1's commit `134bf22` and read it
against `review/pr-feedback-1.md` and `review/pr-feedback-2.md`, the decisions of record for this round.

**Gate state (listed first).** I ran `check_gate.py --gate G4 --feature 009-joiners-movers-and-leavers` (**Observed**).
It reports these as STALE, and nothing else:
- G3: `data-model.md`, `contracts/directory-access-port.md`, `contracts/identity-mock-directory-changes.openapi.yaml`
  and `contracts/bff-job-control-relay.openapi.yaml`. The approved tasks, CR-F009-05 and CR-F009-06 told the
  implementer to change these files. PR feedback 1 ("Also confirmed") says a person re-approves them at this gate.
- G4: `tasks.md`. Since pass 1, the only change is that T061 is ticked.

`check_gate.py --baseline` passed (**Observed**). G0 to G2 rely on their valid approval records.

**Checks.** This session cannot run `npm` without approval, so I did not run build, test, lint or type-check (**not run**
by this reviewer). The implementer's evidence (`implementation-notes.md`, Progress, "PR feedback 2", 17:30) says:
- passed: the full `npm test` (552 of 552 files), build, lint, type-check, validate, residency and graph scopes;
- `npm run test:e2e` was **not run**, because port 5173 was in use.

Each fix also has a recorded run that failed with the fix undone ("First failing runs", last row).

## Earlier findings

| Pass 1 finding | Status | Evidence |
|---|---|---|
| Blocking 1: elevated support administrator keeps other hub roles | **Fixed** | `support-access.ts:62–66`: the elevated branch sets `roles: [SUPPORT_ROLE]`. The new block in `f009-elevation.test.ts:211–273` (TS-F009-ELV-02, dual role with the data steward's groups) covers both paths. **Records path:** reading is allowed; editing and archiving are refused `not_allowed`; export is refused; no non-read action is `allowed`. **Documents path:** opening is allowed; store and move are refused `not_allowed`, with 0 CON-05 calls. The notes record that the records-path case fails with the fix removed (`expected 'changed' to be 'not_allowed'`). |
| Blocking 2: the default local start refuses everyone | **Fixed** (option (a)) | `scripts/start-local.ts:431`: the new `DEFAULT_LOCAL_PROFILE` is `simulated-local.json`. I diffed it against `simulated.json` (**Observed**): it differs only in `profileId` and in removing the two small-seed groups `…c1`/`…c2` from `hubGroupIds`, `hubGroupRoles` and `directoryPickup.groupIds`. `simulated.json` is unchanged, so the F-004 and F-006 tests keep their own profile. `local-start.test.ts:196–254` checks that every group is in the generated seed. It also starts the suite with no `identitySeedPath`, issues a token for a seeded hub user and gets 200 from `/api/me`. The e2e workaround in `global-setup.ts` has been removed. |
| Blocking 3: relay contract gap (T061) | **Fixed** | `bff-job-control-relay.openapi.yaml`: all eight operations now declare `"400": BadRequest`. `BadRequest` uses `AnyProblem` (backend Problem or F-012 Problem), so replacing `Relayed` on four operations still declares F-012's own relayed 400. `BACKEND_400_NOT_DECLARED` is gone, and `expectBackend400` now requires the `BadRequest` ref on every operation. CR-F009-06 in `change-requests.md` records the before and after and the decision. T061 is ticked. |
| Worth fixing 1–6 (scenario expectations, `supportAccess` not wired at start, flattened overlap, `tokenFor` outside `try`, P10 mutation gaps, `listFolders` cast) | **Not fixed. Carried** by PR feedback 1 ("everything else in the review is carried forward") | `relay.ts`, `documents-gateway.ts`, the scenario generator and `start-local.ts` wiring are unchanged since pass 1. The approver should know these are still open. They are not raised again here. |
| Worth fixing 7 (wip commits) | Approver's decision | Unchanged ("No commits (the coordinator snapshots)"). |

## Blocking

None.

## Worth fixing

1. **`test-results/contrast-report-e2e-profile.json` is deleted in the working tree, and `test-results/.last-run.json` says
   `"failed"`.**
   - The e2e attempt that could not start (port 5173 in use) caused both changes.
   - The deleted file is tracked. It is F-010's evidence (last committed in `d7a7203`, `wip(F-010)`), and this feature's
     tasks do not own it.
   - The next coordinator snapshot will commit the deletion, and a failed-run marker with it.
   - **Fix:** restore both files from `HEAD` before the snapshot (`git checkout HEAD -- test-results/`). Or a person
     decides whether `test-results/` should be tracked at all.

2. **`npm run test:e2e` has not run since `tests/e2e/global-setup.ts` changed.**
   - I compared the profiles (**Inferred**, from the diff). The new e2e profile (`simulated-local.json` with the rate
     limit raised) matches the profile the removed filter used to build from `simulated.json`, apart from `profileId`.
     So I expect no behaviour change.
   - However, AGENTS.md asks for all checks before "done", and the notes say "Ready for the code gate".
   - **Fix:** a person (or the next run) runs `npm run test:e2e` with port 5173 free and records the result before
     approving G5.

3. **The G5 and G6 packs are stale.**
   - `governance/packs/009-joiners-movers-and-leavers/G5-pack.md` still says "All 60 tasks are ticked". It does not
     mention PR feedback 1/2, CR-F009-06 or T061.
   - `G6-pack.md` still lists T061 as an open MEDIUM gap (F1, line 76) and FR-002 as "met, contract gap".
   - `implementation-notes.md` and `review/impact.md` are current, but the packs are what the approver opens.
   - **Fix:** regenerate the G5 pack for this round: 61 of 61 tasks, the three fixes, CR-F009-06, e2e not run, and the
     stale G3/G4 files listed above.

4. **The export reply in the new ELV-02 case differs from the wording of decision 1.**
   - PR feedback 1/2 decision 1 says edit, export and delete are "refused with 403 not_allowed".
   - The test (`f009-elevation.test.ts:241–243`) expects export to return `not_found`. This follows F-006's approved
     reply rule AM-04 (a refused export is a read, so it gets the missing-record reply) and the existing CR-F009-04
     text in `change-requests.md`.
   - The implementer applied the approved rule, which is the right order of authority. But the notes do not record
     this as an ASSUMPTION or a departure from the decision text.
   - It is also correct that the documents path has no delete or export operation (`documents-gateway.ts:80–86`), so
     only store and move are tested there.
   - **Fix:** add one line under "Decisions taken by default" in `implementation-notes.md`, so the approver sees that
     export answers `not_found`, not 403, by F-006 AM-04.

5. **`support-access.ts:59–61`: one comment is slightly inaccurate.**
   - The comment says "Only support_admin is kept, as in the refused branch". The refused branch keeps no role at all
     (line 56).
   - RD rule on comments that say why: the comment should not mislead.
   - **Fix:** reword it to "Only support_admin is kept; the refused branch keeps none".

## Assumed defaults (for the approver)

| Item | Default applied | Status |
|---|---|---|
| Export by an elevated dual-role support administrator | `not_found` (F-006 AM-04), not 403 | Follows approved F-006 rule; not recorded as ASSUMPTION (Worth fixing 4) |
| Documents path in ELV-02 | store and move only (the gateway has no delete or export) | Inferred from `documents-gateway.ts` interface |
| Earlier defaults (Q6, Q7/A-05, implementation ASSUMPTIONs) | As in pass 1 | Unchanged |

## Checked and found sound

- **Change matches the decisions and nothing more** (E06 check 1). Since pass 1, the code diff covers:
  - `support-access.ts` (3 lines);
  - `start-local.ts` (default profile constant, `GENERATED_SEED` exported);
  - the new fixture profile;
  - `global-setup.ts` (filter removed);
  - the relay contract and its test;
  - two new test blocks.

  There is no other source change and no new dependency.
- **The dual-role fix does not widen anything.** When elevated, `roles` holds only `support_admin`. Without the
  `elevatedForSupport` mark, F-006 still gives `support_admin` no business grant. Scopes and clearance come only from
  the elevation.
- **The default-start test is real.** It runs the actual `startLocalSuite` on the generated seed. It moves only the
  identity addresses to a free port, and it does not change the group ids. If the default profile still held c1/c2, it
  would get 503 (recorded: `expected 503 to be 200`).
- **The contract test is exact.** Any operation whose 400 is not `BadRequest` now fails
  (`expect(operation.responses["400"]).toEqual(...)`). There is no exemption list left.
- **The docs follow the new default.** `handoff.md` row 4 and the runbook's sources now name `simulated-local.json`.
  `quickstart.md` rows 7 and 10 needed no change in wording, as decision 2 allowed.
- **Protected files.** Since pass 1, the run changed no `AGENTS.md`, `CLAUDE.md`, `.github/**`, `prompts/**` or
  `governance/**` file outside `governance/packs/`. `review/pr-feedback-1.md` and `-2.md` are the person's decision
  records.
- **Secrets, scopes, residency, real data.** The new fixture holds only synthetic `0e5a1000…` group ids and loopback
  addresses. There is no new Graph scope and no region.

INJECTION-SUSPECT: none found.
