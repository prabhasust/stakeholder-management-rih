# Independent review: pr gate

Pass: 4

Blocking findings: 2

**Needs input.** The merge onto F-051 type-checks and lints, and the pass 3 fixes are in. Two things introduced in this
round need a fix or a decision. Separately, the merged system has never been started (see "Before you approve").

Reviewed: the staged, uncommitted merge of `sdd/F-051` (`8ab2949`) into `49e6014`, mainly the files that differ from
both sides, with `E06-code-review.prompt.md`.

Run in this review (**Observed**, simulated mode):

- Type check and lint passed (token-use 0 findings). `check_gate.py --baseline` passed.
- `tests/unit`: 343 files passed, 1 failed (4,003 tests passed). `tests/contract`: 81 files passed, 2 failed (924 tests
  passed). All three failures are the missing GEN-018 review record.
- Not run: build, security, system, integration and browser tests, `tokens:contrast`, residency, Graph scopes,
  `gitleaks`.

## First: stale approvals

`check_gate.py --gate G4` (Observed) reports G3 stale for `data-model.md`, `plan.md`, `research.md`, `threat-model.md`,
`contracts/interaction-answer-key.schema.json`, `contracts/interaction-bff.openapi.yaml`,
`contracts/interaction-screens-ui.md` and `contracts/timeline-building-block.md`, and G4 stale for `tasks.md`. All are
expected. Re-approve them at this gate.

## Earlier findings (pass 3)

| Finding | Now |
|---|---|
| Name FR-021, the date part of FR-019 and FR-029 in G5 pack gap 1 | Fixed |
| CR-F016-09 and OI-F016-21 open | Fixed: accepted with conditions. The decision-log row is missing (below) |
| Reload words after an unknown outcome blamed another person | Fixed, with a test |
| Focus lost when "Show more" failed twice | Fixed, with a test |
| Test time limits raised to 30 s | Listed in G5 pack section 5 for you to agree |
| Pack, notes, impact and a test-result deletion uncommitted | Fixed (`49e6014`) |
| Rebase, full suite, browser tests, `gitleaks` | Partly: merge staged. Browser and system tests blocked; `gitleaks` not run |
| Store calls for large organisations; calendar-event sources; draft with no people; topic names in history | Still open, listed in G5 pack section 4 |
| `door-registry.ts` says "later tasks"; large `InteractionForm.tsx` | Not fixed (not required) |

## Blocking

- `services/bff/src/access/access-logging-steps.ts:223` (`withQuestionLogged`): the new hidden-links entry writes
  `detail` with the key `check` (`…;check=hidden_links`). F-006 does not allow that key. F-006 `data-model.md` section 8
  says "no other key; contract enforces the pattern", and the same pattern is in
  `packages/canonical-model/schemas/access-log-entry.schema.json:48` and
  `specs/006-access-model/contracts/access-bff.openapi.yaml:524`. So every confirm and date change puts a row in the
  security log that breaks its schema, and the access report that returns it breaks its contract. The records mock does
  not check the pattern, and `tests/unit/interaction-hidden-links-log.test.ts` only looks for the text, so tests pass.
  **Inferred:** a store or validator that enforces the pattern would refuse the entry, and the change would fail as
  `log_unavailable`. Fix: either leave `check=` out, or add the key through a change request to F-006 (data model,
  schema, BFF contract). Either way, make the test validate the written entry against the schema.

- `data/synthetic/assistant-question-set.ts:558-560` (`sixWeekDraft`): the agreed answer to FS-ASK-01's reference
  question now leaves out most of the meetings the hub holds. Counted on `seeds/sys-006.json` (confirmed ACT Government
  meetings, last 42 days, approved attendee): **29** without F-050's 3 layout cases; the agreed answer holds **9**.
  - 14 of the 20 missing are F-016's case meetings (`PACK-INT-7nnn`).
  - **6 are the pack's own meetings** (`INT-139, 140, 142, 144, 146, 148`). They drop out because the filter also
    removes every `PACK-LNK-7nnn` link, and those include the attendee links F-016 added to the pack's 150 interactions.
  - The code comment, the notes and G5 pack section 2 say only F-016's own meetings and people are left out.
  - This goes against F-019's approved spec ("the pack's confirmed meetings with ACT Government in the six weeks before
    T", `spec.md` lines 192 and 296) and FS-ASK-01 ("all the meetings"). Ask would show 9 meetings while the timelines
    show more. The tests still pass because the key itself was narrowed.

  Fix: the product owner, as owner of F-019 and F-028, decides before approval. Either raise the 50-source limit by
  change request and restore the full answer (**PROPOSAL**, recommended), or record that the reference answer is a named
  subset. In both cases correct the comment and the pack, and add a test that compares the key with the seed.

## Worth fixing

### Before you approve

- **The merged system is unproven.** No system or browser test can run until a person records GEN-018 and GEN-009-R8.
  That covers the merged server routes, the confirm and date-change refusals, source reads through the one documents
  mock, and every F-016 screen. The G5 pack says so and recommends holding; I agree. Run them, look at the person,
  organisation and interaction screens, and have any fixes reviewed.
- `DEC-F016-CR09` is not in `governance/decisions/DECISIONS.md`, here or on `main`, yet CR-F016-09, ADR-F016-09, the
  open items and the release note cite it. Fix: add the row before merge.
- G5 pack section 4 gap 4 leaves out two visible differences from design-system 12.1: there is no "Interactions" tab
  (the history sits under "Summary"), and the summary is behind "Show summary" instead of showing two lines. Fix: add
  them, so you judge them with the rest.

### Before the merge commit

- `sdd/F-051` has moved three commits past the merged point (`65e90af`, `7b6ba54`, `792650c`: its G5 record, pack, notes
  and test results). Take them in.
- `test-results/contrast-report.json` is staged as added but deleted in the working tree, and `.last-run.json` is
  modified. Fix: restore both, so a `git add -A` does not delete F-051's report.
- Delete the two emptied files, `apps/web/src/features/register/SummaryColumns.tsx` and `data/synthetic/held-seeds.ts`.

## Assumed defaults for the approver

| Item | Default applied |
|---|---|
| Q6 (confirm or change before G5) | A Relationship Owner updates interactions of owned stakeholders as well as their own |
| Q1 to Q5 | Never overdue; follow-up places hidden; system entries look different; confirmed stays confirmed; organisation timeline includes units below |
| DEC-F016-07, -09, -12 | Engager "shared" read as own only; calendar events unavailable; `/interactions` holds only restore links |
| Build | Restore accepts no `If-Match`; ids of a new interaction come from caller and `Idempotency-Key`; a type can only be retired; 20 people per query; bad filters named `filters.<name>`; pack rows from 7001; overdue commitments in the key go by due date |
| FR-005 on the new layout | The header card counts as "key details"; the history sits above "Key facts" on narrow screens |
| Deleted source document | The owner is told "no longer available" |

## Checked and found sound

- `sys-001.json` and `sys-001-changes.json` differ from F-051's only in the pack version and record id, and their
  SHA-256 values match the G5 pack.
- Seed counts (**Observed**): 150 pack interactions, 37 case interactions, 7 topics, 2 commitments, 707 F-016 links, no
  duplicate item id. The plan holds 7 types, 14 write forms and 50 cases.
- Merged `server.ts` keeps the F-019, F-028 and F-016 routes, body routes and size limits (read, not run).
- `App.tsx` and `Shell.tsx` keep the Ask wiring and add F-016's providers and pages.
- "Log interaction" is hidden for an archived person and while editing, and shows only when the user may create.
- Sandbox and live still make no hidden-link call; the `runSimulatedOnly` gate is in place.
- If the hidden-link log entry cannot be written, the change is refused.
- Under human-owned paths, only F-016's G5 pack differs from F-051's side because of this run.
- No secret, real data or live connector setting seen in the parts read (by eye; not a scan).

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved (hash as given in the G5 pack) | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | as on this branch (hash as given in the G5 pack) | `5e1481453895` |
| `specs/016-interaction-history/review/pr-feedback-3.md` | 8 Dec 2026 | not computed |
| `specs/019-assistant-connector-and-ai/spec.md` | as merged | not computed |
| `design/design-system.md` | section 12.1 | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
