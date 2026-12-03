# Independent review: pr gate

Pass: 1

**Blocked.** Reviewer: independent agent, read-only (E06 code review plus `prompts/author-self-check.md` "Implement"). Branch `sdd/F-007` at `69467f2` plus the uncommitted working-tree files. Base branch `chore/sdd-factory-setup`. The F-007 diff is 204 files.

Blocking findings: 5

## First: stale approvals (expected, for the approver)

`check_gate.py --feature 007-document-store-connector --gate G4` (**Observed**) reports:
- **G3 STALE** for `plan.md`. The approved tasks told the implementer to make these edits: T001 changed the spec hash, and G4 decision 3 changed "DS-01 to DS-09" to "DS-01 to DS-10" at lines 14, 63 and 208. I diffed the file and saw nothing else.
- **G3 STALE** for `contracts/document-store-graph.openapi.yaml`, version 1.0.0 → 1.1.0. Convergence feedback 1 item 2 added `updateListItemFields`, `ListItemFields` and `listItem`. Each change is additive (diffed).
- **G4 STALE** for `tasks.md`. It has the T027 and T092 ticks, plus "Phase 11: Convergence" (T096–T100), which the converge run appended in the uncommitted working tree.
- These were changed under CR-F007-02 and are re-approved at this gate: F-008 `pack-additions.schema.json` and F-048 `local-pack.schema.json`. F-005 `record-store-webapi.openapi.yaml` 1.2.0 was changed under CR-F007-01.
- The diff to `governance/approvals/007-document-store-connector/G4.yaml` in the working tree is a person's notes, not the run's work. It is not a finding.
- `check_gate.py --baseline` passed.

## Blocking

- **`connectors/document-store/move-across-scopes.ts` lines 98–106, 116 and 157–167, with `move-repeat.ts` line 13. A timed-out DELETE that SharePoint actually applied leaves the file in no reachable place, with no `IncompleteMove`.**
  - What happens: `repeatStep` treats `timeout` as a passing failure and repeats the `remove_old_item` step. Each try first runs `checkDeleteGuard`, which reads the old item. Suppose SharePoint applied the first DELETE but the 8,000 ms attempt limit ran out first. The repeat's `getItem` then returns 404, which `checkDeleteGuard` turns into `wrongFrom()` (`bad_data`, field `from`). Line 116 rethrows that error with **no `IncompleteMove`**.
  - The result: the old item is gone and the only copy sits in `_srih-move`. The caller gets `bad_data`. The gateway sends no `flow.failed` event and raises no alert (`documents-gateway.ts` line 210 only reports when `incompleteMove` is present). F-006 receives no journal to hold. A later repeat without a journal finds the staged copy and again answers `bad_data` (`missingFromAnswer`). The file stays unreachable for good, and the hub does not show it as "moving".
  - What this breaks:
    - FR-006: "a repeat tells 'old item removed by an earlier try' from 'wrong item reference' by the move's own journal entry, never by a 404 alone". Here a 404 alone decides.
    - FR-006, Story 2 scenarios 5 and 7, SC-004: the file is in neither place only in the held state, which is raised as `IncompleteMove`.
    - Threat-model row D-02.
  - Why no test caught it: the mock cannot produce this case. `mocks/document-store/server.ts` line 371 applies nothing for a caller that left during a slow reply, and T-FLT-02 (`document-store-faults.test.ts` line 70) asserts exactly that. Real SharePoint does apply a slow write. Spec Story 6 scenario 2 says so: "A slow store may still complete after 'timed out'".
  - **Fix:**
    - Inside the remove step, once this call has sent a DELETE, treat a 404 on the guard's re-read as "removed". Record `remove_old_item` and go on to promote. The alternative is to end with `IncompleteMove` (`holdState: held_unreachable`), never with a bare `bad_data`.
    - Add a mock fault that applies a write and then delays its reply past the attempt limit.
    - Add a test, test first, that times out the DELETE after it was applied and expects either `moved` or a held `IncompleteMove`.

- **`connectors/document-store/document-store-connector.ts` lines 364–368 (convergence C2, task T097, unticked). A stored file can be left with no label.**
  - `updateListItemFields` is awaited before `applyLabel`, so a failure there skips the CON-12 label call. The file stays uploaded in its folder with no label. A kept text field over 255 characters makes the mock answer 400 on every repeat (I confirmed the code path).
  - This breaks FR-035 and FR-010 ("never told stored when not" holds, but the label is never applied and the failure is not reported as `stored_label_not_applied`) and SC-013.
  - **Fix:** build T097 as written. Check kept fields against `ListItemFields` before any call, and still call `applyLabels` when the fields update fails. Write the test first.

- **`connectors/document-store/document-store-connector.ts` lines 397–400 (convergence C1, T096, unticked). This behaviour has no test, against constitution P10.**
  - A kept field whose value is not text, a number or true/false is dropped and named. No case in `tests/integration/document-store-data-class.test.ts` asserts this (3 cases, **Observed**), and it was never seen failing.
  - Constitution 1.1.1 says a test never seen to fail is a reported gap that the code gate decides. It is not a pass.
  - **Fix:** build T096: add the case, see it fail with the drop taken out, and record the run. Or, if the product owner rejects the behaviour, remove it.

- **`mocks/ring-fence-probe/probe.ts` (convergence C3, T098, unticked). `npm run probe` never runs the four document doors.**
  - `probeDocumentDoors` is defined in `door-registry.ts` line 109 and called from nowhere outside the vitest file (grep, **Observed**).
  - FR-019, US7 scenario 12, quickstart step 9 and T051's test line ("`npm run probe` reports no leak") are only partly met. A document leak would not fail the probe run.
  - **Fix:** build T098.

- **`sandbox-handoff.md` item 1, plan P5. Contract lint (Spectral) still not run at its G5 deadline.**
  - The product owner's decision (tasks feedback item 3) moved the deadline for linting the three contract files to **G5**. `implementation-notes.md` §4d still records it as "not run".
  - The OpenAPI file has also changed since then (1.1.0), so it is now unlinted twice over. Approving G5 as it stands passes the deadline without the control and without a new decision.
  - **Fix:** the tech lead runs Spectral on the three contract files and records the result, or a person records a new deadline.

## Worth fixing

- **`document-store-connector.ts` line 142: retries are not counted.** The diagnostic always sends `retryCount: 0`, whatever the retries, and so does `failureResult` (line 543). F-005's connector counts them (`record-store-connector.ts` line 90). As it stands, the diagnostics hide throttling and retries from operations. Fix: carry the count out of `retryConnectorCall` or `repeatStep`, as F-005 does. (ADVISORY / FR-017 diagnostics.)
- **`services/bff/src/documents/documents-gateway.ts` lines 209–211: a failed event or alert loses the journal.** If `sendSecurityEvent` or `raiseAlert` throws, `moveDocument` rejects. The connector result, including the `IncompleteMove` journal F-006 must hold, never reaches the caller. If the event fails, the alert is not raised either. Fix: send each separately, catch and log each failure (RD-23), and always return the result (E06 check 4).
- **`mocks/document-store/server.ts` line 371: the mock is less faithful than SharePoint.** A slow write that the caller abandons is never applied. That is the opposite of what Story 6 scenario 2 describes, and it hid the first blocking finding. Fix: apply the write after the delay, as SharePoint would, and keep T-FLT-02's "a repeat leaves one file".
- **Copy step: an applied but timed-out `copyItem` leaves an extra file.** In `move-across-scopes.ts` lines 137–150, a timed-out `copyItem` is repeated without first looking in `_srih-move` again. If the first copy was applied, the repeat gets a 409 and the move ends `conflict` (recoverable through the journal), or, where names do not clash, it can leave a second staged file. Fix: call `findStagedCopy` again before each repeat.
- **RD-04 (file size, target 300 lines):** `document-store-connector.ts` has 609 lines, `mocks/document-store/server.ts` 480 and `operations.ts` 398. No reason is given in the "How to read this change" note. RD-03 (function size, target 40 lines): `moveDocument` (~50), `moveAcrossScopes` (~63) and `handle` in `server.ts` (~75). Fix: split the files, or give the reasons in the PR note.
- **`connectors/document-store/quick-xor-hash.ts` lines 1–3: the header is wrong.** It says the connector compares the hash "with the bytes it downloaded". The only use is `store-once.ts` (a repeated store's same-bytes check); the download path checks no hash. This breaks RD-16/RD-18 (comments must be true). Fix the comment.
- **`document-store-connector.ts` line 85: formatting (RD-08 readability).** `const isRepeatableWrite =(category…` is missing a space.
- **`implementation-notes.md` line 3 is out of date.** It still opens with "Needs input … G02-F007-01 … the tasks it blocks are left unticked", but G02-F007-01 is decided and built (§3), and T027 is ticked. §4a T080 (line 152) still says the architecture shows `sys-010` "waiting for G02-F007-01". Fix: update the status line and that note.
- **Commits.** The branch's F-007 commits are bundled `wip(F-007): …` commits, not one task per commit with `T### [FR-###]` messages (AGENTS.md "Commits", RD-27). The coordinator chose this. A person decides whether to squash with a task map or accept it.
- **T099 and T100 (convergence C4 and C5, MEDIUM, open).**
  - C4: the connector-level audit test does not check the SYS-010 `applyLabels` events end to end.
  - C5: T-SET-03 failed in 1 of 4 full runs and was not investigated.
- **The security scan was not run** (no scan command; gitleaks not installed). The G4 note accepts this and carries it to G7. Listed so the approver sees it.

## Assumed defaults (for the approver to confirm by approving)

| Question | Default as built | Seen in code or data |
|---|---|---|
| Q1 | F-006 owns the cascade that asks for a move; F-007 gives the move operation | No cascade in F-007 (gateway `raiseAlert` injected) |
| Q3 | No queue or copy in the connector; the caller gets unavailable, timeout or throttled | None found |
| Q4 | Only the classes SYS-004 may receive are sent; the others are dropped and named | `filterExtraFields` |
| Q5 | Exactly one parent record | `exactlyOneParent` |
| Q6 | Seed: ≥1 of each of 7 types, ≥1 per folder, the pack's plants, 2 fault fixtures, traps, a canary per scope at restricted | Counted below |
| Q7 | No product request limit written; headroom moved to F-036 | `SIMULATION_ONLY_REQUEST_LIMIT` |
| Q8 | A move acts as the requester, who must open both folders; no service fallback | `run(..., "signed-in")`, `openFolder` both sides |

None contradicts an approved source as built.

## Checked and found sound

- **Seed output, counted** (`data/synthetic/seeds/sys-004.json`, **Observed** by grep):
  - Pack version `2.4.0`.
  - 16 `document` items, with all 7 types present: formal-letter 3, ministerial-correspondence 4, briefing-note 2, talking-points 3, submission 2, technical-document 1, board-paper-extract 1.
  - All 6 folders hold items: network general 7, sensitive 5, restricted 1; retail-facing general 1, sensitive 2, restricted 1.
  - 3 access plants (ACCESS-008/009/010), 4 injection-trap placements, 2 canaries (`CANARY-D7-NET`, `CANARY-D7-RET`, one per scope at restricted), and 2 fault fixtures (DUPLICATE, MALFORMED).
  - That meets the Q6 default and FR-026. `sys-010` holds `drive-network` ×18 and `drive-retail-facing` ×6 (FR-033, CR-F007-02).
- **Identity and C1:**
  - Every user operation refuses a service identity before any call (`run`, line 134).
  - Set-up is the only path that gets the service credential, and it is refused outside simulated mode unless `sitesSelectedApproved` (lines 523–529).
  - The removal in a move is the user's DELETE, after the DS-10 remove check, which runs before any copy (line 443).
  - The mock refuses a service DELETE and service tokens on user routes (`server.ts` lines 343–348).
- **Ring-fence:**
  - A hidden item and a missing item get the same answer (`visibleFile`, `openFolder`, `missingFromAnswer`), and staging items are excluded from every route (DS-07).
  - The gateway refuses any parent field other than `table` and `recordId` and reads scope and sensitivity through CON-08.
  - Audience preview returns groups only.
- **Live and residency:**
  - `live` is refused at construction (`settings.ts` line 88).
  - `check_residency.py` and `check_graph_scopes.py` passed, per implementation notes §4d. I did not re-run them.
  - No Graph scope is named in product code.
  - The one test placeholder token (`document-store-settings.test.ts` line 99) is a synthetic non-credential.
- **Store exactly once:** `store-once.ts` uses `conflictBehavior=fail`, then compares size and hash. A timed-out write is not repeated in the call (T-FLT-02). The same-bytes repeat is covered by T-STO-05.
- **Protected files:**
  - Nothing under `.github/`, `prompts/`, `AGENTS.md`, `CLAUDE.md`, `.specify/memory/` or `governance/standards|harness|baseline/**` changed on the branch.
  - The `governance/` changes are approval records written by a person (G2/G3/G4 and `directory-review-GEN-006.yaml`), G01 stop notes and gate packs.
  - The permission register was not edited; T062 reads a fixture.
- **No package added:** `package.json` and the lock file are unchanged (§5).
- **Tests are behaviour tests:**
  - Each test file has a first-failing-run row (§4), and the ones that passed on first run have mutation checks recorded (T065/T066, T069, T082).
  - The harness-wide service-call guard (T078) runs in every harness `close()`.
- **"How to read this change"** (implementation-notes §7) matches the file set in the diff.
- **Checks:** build, lint, type-check and the full `npm test` (448 files, 0 failed) are recorded as **Observed** by the implementer and the coordinator on `69467f2`. I did not re-run them in this review.

## Sources used

| Path | Hash (first 12) |
|---|---|
| `prompts/independent-review.md` | read in this session |
| `governance/prompts/reviews/E06-code-review.prompt.md` | v2.4.0 |
| `governance/standards/code-readability-standard.md` | read in this session |
| `specs/007-document-store-connector/spec.md` | as at `69467f2` |
| `governance/approvals/007-document-store-connector/G3.yaml`, `G4.yaml` | working tree |
| `specs/007-document-store-connector/implementation-notes.md`, `tasks.md`, `G6-pack.md` | working tree |
