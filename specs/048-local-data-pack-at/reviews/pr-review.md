# Independent review: pr gate

Pass: 1

Blocking findings: 0

Reviewed against `E06-code-review.prompt.md` and the Implement items of `prompts/author-self-check.md`. Evidence labels: **Observed** = I ran it in this review; **Inferred** = I read it.

## First item: stale approvals the person re-approves at G5
- `check_gate.py --gate G4` reports G3 STALE for exactly three files: `specs/048-local-data-pack-at/plan.md`, `quickstart.md` and `contracts/generator-cli.md`. This is the expected case: T078 told the implementer to update them (DEC-18 recorded as decided; quickstart wording). `docs/architecture/architecture.md` was also edited and is named in the notes. G4 is not reported stale (Observed).
- `git diff HEAD` on `governance`, `.claude`, `.github`, `AGENTS.md`, `CLAUDE.md`, `policy`, `.specify/memory`, `prompts` is empty (Observed): protected files untouched.

## Blocking
None.

## Worth fixing
- `data/synthetic/generated/name-screen-report.md`, row GOV-003: the "Replacement" cell is empty (the look-alike pair was regenerated together). FR-018 says each rejected name is listed with the name that replaced it. Fix: print the replacement for the pair member, or write "see pair partner GOV-018", so two builds can be compared row by row.
- Same report: "Regenerated 11" against "Rejected 10". The extra one is the pair partner (`screening-record.ts:32`). Correct, but SC-004 reads "100% of the rejected names are regenerated". Fix: one line in the report saying regenerated includes pair partners.
- `tests/unit/answer-key-isolation.test.ts`: the implementer narrowed F-003's isolation test so `interactionType` is allowed in `pack.json`, because the G3-approved contract needs it. This was disclosed. It is a weakened F-003 control, so the person should confirm at G5 that `interactionType` is not answer-key data (it is a fact of the interaction, not ground truth), or raise a change request to rename it.
- `contracts/required-values.schema.json`: `oneOf` on `target` cannot validate a whole number. The test works around it by reading it as `anyOf`. Fix: a G3 change request to the schema. The implementer reported this.
- Over-time shape check (`SH-TIME-YEAR-END`): the year-end rate in the pack is exactly 0.000 a day (Observed). It passes the "at most 20%" rule, but a pack with no activity in the window does not show a "dip", and the check cannot tell a dip from an empty window. A small floor, or a note that zero is accepted, would make the intent plain.
- Unticked tasks: T078, T086, T087 (4 `[ ]` lines in `tasks.md`, Observed). The quickstart steps 2 and 3 as typed (`npx tsx`) and the CPU count were not run, because the shell asked for approval. Their behaviour is covered by tests that pass, but the person should run them by hand and tick the boxes. `gitleaks` was also not run. CPU count is missing for NV-01 evidence.
- Lint and type-check are claimed passing from empty output, not from an exit code (implementation notes). I did not re-run them. Treat as **Inferred** until the person runs `npm run lint` and `npm run type-check`.
- The glossary terms (OPEN-01, DEC-11) are still to be added by a person before G5; `governance/harness/glossary.yaml` is human-owned.
- NV-02 (every name invented) cannot be proved by a test; it needs the person's read of `tests/fixtures/name-screening/*`, `data/synthetic/persons/name-lists.json` and `cast-plan.json`, and of the `pending` entries in `writing-audit.json`. The nine test-list entries I read are plainly invented and all sit under one fictional "(test only)" organisation (Observed).
- Review of the test files was by sampling assertion counts (5 to 20 `expect(` per file in eight files), not by reading every test. The mutation tests in `reconciliation.test.ts` and the build test assertions look sound by their count and the notes; I did not read all 77 files.

## Output counted against the specification (Observed)
Source: `npm run reconcile` (exit with every value `pass`) and `jq` over `data/synthetic/generated/pack.json`.

| Item | Specified | Found |
|---|---|---|
| Organisations | 10 exactly | 10 |
| Government people | 38 to 42 (40) | 40 |
| Interactions | 143 to 157 (150) | 150 (also 500 links, 20 commitments, 330 pack items) |
| Evoenergy accounts | reported, not reconciled | 12 (8 engagers) |
| Canaries, traps, hard cases, filter plants | 40, 15, 80, 12 | 40, 15, 80, 12 |
| Access plants, write attempts | 20, 5 | 20, 5 |
| Fault fixtures | 2 per mock | 2 per seed, 48 in total for 24 seeds |
| Section 9.3 shares | within 5 points; above-zero targets have at least one item | all 33 share rows pass; for example sensitivity 80/16/4 and scope 85.3/14.7 |
| Shape rows (engager, stakeholder, over time) | FR-003 | all pass: top quarter of engagers 50%; 7 people hold half; 5 have none; 88 against 62 interactions |
| Screening | at least one rejection of each reason, a government person and an Evoenergy account | exact 3, partial 5, collision 2; EVO-003 and several GOV rejected; result passed |
| Kind of list, clearance | "test list", "screened against a test list only", not cleared | all three present in `pack.json` `screening`; `clearedForClientShowcase` is false |

The output is the size the specification sets; no requirement is ticked on a fraction of its size.

## Checked and found sound
- `npm test`: 77 files, 295 tests passed (Observed). The notes' count matches.
- The change matches the tasks: the files listed in "How to read this change" are the files changed; no new dependency in the diff files I looked at (`package.json` change is scripts only, Inferred from the notes; not diffed line by line).
- The reconciliation reads its targets from one table, each value naming its section and SDS version (`local-required-values.json`); the generation plan and the table are separate files, so the check does not read what the generator reads.
- Supplied-list controls (pipeline refusal, path inside the checkout, no fallback to the test list, counts only) are each backed by a named test in the notes' threat-control list; I read the notes and did not run a supplied-list build.
- The test list is marked invented, names a fictional organisation and never a section 4.2 organisation or Evoenergy, as D-Q13 requires.
- The committed pack reports itself not cleared and offers no way to mark it cleared (FR-017).
- Notes carry a "How to read this change" section and list the plan documents updated, as the self-check asks.

## Assumed defaults for the approver
| Default | Source | Contradicts an approved source? |
|---|---|---|
| Non-committed builds write seeds and answer key under `<output>/` (only `data/synthetic/generated` writes the committed folders) | implementation-notes, "Decisions I made" | No; it protects committed seeds |
| Audit record is one JSON line on standard error | same | No |
| Default list age 365 days (DEC-18) | decided at G3 | No |
