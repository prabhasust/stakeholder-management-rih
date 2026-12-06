# Independent review: pr gate

Pass: 4

Blocking findings: 0

**Needs input before merge (not a defect in the code).** This pass reviews the rebase round (`review/pr-feedback-2.md`): the staged, uncommitted `--no-commit` merge of `chore/sdd-factory-setup` on top of `b45c98a`. The tree has no conflict markers and no unmerged paths (**Observed**). After the merge, **53 of 176 test files in the main run fail**, all with one recorded cause: no review record for seed GEN-014 (`implementation-notes.md` §12). `governance/approvals/004-sign-in-with-entra/` has no `directory-review-GEN-014.yaml` (**Observed**). So the whole integrated system (three features' parts in one start) has **no passing system-level test evidence** in this run. See W1.

**Stale approvals (expected; list for re-approval at this gate).** `check_gate.py --feature 019 --gate G4` → `GATE CHECK FAILED`, six items (**Observed**):
- **G3 STALE** on `data-model.md`, `plan.md`, `quickstart.md`, `research.md` and `contracts/assistant-copilot-studio.openapi.yaml`. The earlier items (data-model §5.2 and §12) were directed. The new ones come from decision 2 (port 3445 to 3447; pack 2.8.0), and `review/impact.md` lists them. The contract change is the vendor contract's server URL only (`:3447`).
- **G4 STALE** on `tasks.md`. The only change this round is the T012 tick (**Observed**, `git diff HEAD`).

## Earlier findings (pass 3)

| # | Finding | Status |
|---|---|---|
| W1 | Authority for the §5.2 uuid v5 decision | **Not fixed.** Still a PROPOSAL (`implementation-notes.md` §11). A person files it before push. Carried |
| W2 | T-OFF-01 unproven as "only the CF1 case" | **Superseded.** T-SEED-01 is now fixed by the version change (T012 ticked), but T-OFF-01 cannot run until GEN-014 is recorded. Carried into W1 below |
| W3 | Readability of data-model §5.2 | **Not fixed** (text unchanged). Still worth fixing |
| W4 | Python checks not run with `/usr/bin/python3` | **Not run at all this round** (`implementation-notes.md` §12 Checks). Carried into W2 |
| W5 | gitleaks not run | **Not fixed.** Carried into W2 |
| W6 | T-OBO-01 carrier open | Carried (a person decides by G6) |
| W7 | CR-F019-05 owners' acceptance | Carried |

## Blocking

None.

## Worth fixing

- **W1. Test evidence for the merged system is missing; a person must unblock it.**
  - A person records the GEN-014 and GEN-009-R4 reviews (the product owner; the agent must not write `governance/approvals`). Then run `npm test` and the offline suites again.
  - The failing files are the ones that prove most of F-019's access and AI behaviour: the `assistant-*` integration and security tests that start the system, `register-write-faults`, `access-started-backend`, `records-offline`, `access-offline`, `outlook-offline`, `local-start*` and `start-command`.
  - The claim that they pass once the review exists is **Inferred**, not observed. The cause is believable. The review file really is absent, and `sys-001.json` and `sys-001-changes.json` match the recorded hashes (below). But a green run is the only evidence for the hand-merged `system-definition.ts`, `start-system.ts`, `server.ts` and `probe.ts`.
  - I could not run tests myself (read-only review). If any file still fails after the review is recorded, treat it as a real finding.
- **W2. Checks not run this round:** security scan (gitleaks; not installed), `check_residency.py` and `check_graph_scopes.py` (the notes say "not run" after the merge), and the offline suite on its own. Run them before merge, with `/usr/bin/python3` as pr feedback 1 asked. `npm run build`, `lint` and `type-check` are recorded as passing (recorded by the implementer; I did not re-run them).
- **W3. The G5 pack is stale for this round** (`governance/packs/019-assistant-connector-and-ai/G5-pack.md`, lines 3, 29, 63, 69, 142). It still says T012 is unticked, seeds at 2.5.0, one failing CF1 test, and nothing about the rebase, port 3447 or the 53 failing files. `tasks.md` now ticks T012. An approver reading the pack alone would be misled. **Fix:** refresh the pack from `implementation-notes.md` §12 before the person decides G5.
- **W4. Authority for the port change.** Moving the assistant mock from 3445 to 3447 changes DEC-F019-08 and a plan decision. It was needed (F-017's mail mock holds 3445 and its calendar mock 3446, **Observed** in `mocks/outlook-*/server.ts`). The notes record it as a PROPOSAL for the product owner. DLG-001 lists "change to a public interface" among decisions a person owns, so the product owner should confirm it at G5. The change is consistent: no other `344x` use in the code clashes (**Observed** by `git grep`).
- **W5. `tests/unit/register-pack-items.test.ts` "unchanged since 2.5.0"** now allows one record to differ by the FILTER-013 marker in its hidden notes. It is narrow (marker appended to that one field; any other change still fails), and CR-F019-03 plants it. Listed so the approver knows an F-014 test was loosened.
- **W6. Carried from pass 3 and not changed:** data-model §5.2 readability (separator is F-006's newline); the uuid v5 decision record; T-OBO-01 / UAT-19 / UAT-20 cannot run until the sandbox token source is decided; CR-F019-05 owners' acceptance.
- **W7. `governance/decisions/agent-delegation.yaml`** differs from the base branch (`features_named` lacks F-050; `expires` 2026-12-07 versus 2026-12-09). It matches the commit this run started from, so the base branch moved on. The merge takes the base's version. Not a finding. Note that the delegation under which decisions 1 and 2 were taken expires on the version in this tree on 2026-12-07.

## Assumed defaults for the approver

| Default | Status |
|---|---|
| Assistant mock at `127.0.0.1:3447` | Needed by the clash; confirm at G5 (W4) |
| Pack 2.8.0 after F-014 2.6.0 and F-017 2.7.0 | Decision 1 item 3; matches `pack.json`, three contracts and the version tests |
| Six-week question names only active, not-unverified, ACT Government attendees | Generator change forced by F-014's register cases (`assistant-question-set.ts`); the key stays computed from the seed |
| `doors.assistant` stays `null`; `withoutAssistantToken` is test-only; document ids are uuid v5; SCK-05 and SCK-06 defaults | Unchanged since pass 3 |

## Checked and found sound

- **Generated data.** `sys-001.json` SHA-256 `3f771cab…8b486f` and `sys-001-changes.json` `0dcb00b6…df156edf02` match the notes (**Observed** by `sha256sum`). Compared with `chore/sdd-factory-setup`, `sys-001.json` differs only in `generationId` GEN-013 to GEN-014 and `packVersion` 2.7.0 to 2.8.0, and `sys-001-changes.json` only in `reviewRecordId` GEN-009-R3 to R4 and `packVersion`. Nothing else changed (**Observed**, word diff).
- **No governance approval was written** by the run: the staged `governance/approvals` additions are earlier features' records and F-019's own G2 to G4. There is no GEN-014 review file.
- **Merge resolution (read, not run):**
  - `server.ts` keeps F-014's `register-read` and `register-write` routes and F-019's ask and five AI control routes, in `ApiRoute`, `BODY_ROUTES` and the body-error branch (the `body` field is still named for register writes).
  - `system-definition.ts` and `start-system.ts` hold the ports for every part, including `assistant` in the free-port plan. The `sys-009` seed is excluded from the readiness-only parts.
  - The ring-fencing surface list adds F-019's `assistant` row and keeps F-006, F-008 and F-014.
  - The framework items test checks that the AI switch row is last and the Outlook block just before it, so the earlier answer-key positions stay put.
- **Version 2.8.0** is asserted as a literal in the three version tests that changed (`framework-pack-items`, `register-pack-items`, `assistant-seed`). They fail if the version is wrong.
- **Seed counts** are recorded: `sys-009` 3 records and 65 questions, `sys-002` 65, `sys-021` 80 (**Observed** in the notes; I did not recount the files).
- **`tasks.md`** changed only by the T012 tick this round.
- **Protected files.** The run changed nothing under `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/`, `prompts/` or `policy/`. Differences under `governance/` come from the merge or the base branch.
- **Safety rules.** No live connector, new Graph scope, region outside Australia or real data appears in the code diff I read. The assistant mock stays on loopback.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/independent-review.md` | working tree 2026-12-06 | not hashed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not hashed |
| `prompts/author-self-check.md` (Implement list) | working tree 2026-12-06 | not hashed |
| `specs/019-assistant-connector-and-ai/review/pr-feedback-2.md` | staged merge on `b45c98a` | not hashed |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` §11 and §12 | staged merge on `b45c98a` | not hashed |
| `governance/packs/019-assistant-connector-and-ai/G5-pack.md` | working tree 2026-12-06 | not hashed |
| `data/synthetic/seeds/sys-001.json`, `sys-001-changes.json` | staged merge | `3f771cab8cec`, `0dcb00b6ed00` |
