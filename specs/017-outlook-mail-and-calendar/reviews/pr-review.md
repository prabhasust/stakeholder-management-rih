# Independent review: pr gate

Pass: 5

Blocking findings: 0

Reviewed against `governance/prompts/reviews/E06-code-review.prompt.md` (2.4.0), `prompts/independent-review.md` "Later passes", the pass 4 review and `review/pr-feedback-4.md`. I read the worktree and ran `git`, `grep` and `shasum`. I did not run build or test commands, so the check results below are the builder's (**Inferred** for me). I did not run the G5 gate check.

## Earlier findings (pass 4)

| Pass 4 finding | Status |
|---|---|
| Blocking: the merge is uncommitted and steps 2 to 5 are not done | **Fixed.** The merge is committed as `1a0a5d1`. Steps 2 to 5 are done and recorded (below) |
| Worth fixing: the pack's checks line must come from that session's runs | **Not fixed.** G5 pack §§1, 5 and 8 still carry the pre-rebase runs (see below) |
| Worth fixing: name the tests that fail only because the GEN-013 and GEN-009-R3 reviews are missing | **Fixed.** `implementation-notes.md` "Rebase on F-014" names the files and the two missing review records |
| Worth fixing: G5 pack §4 says "Ten" where "Nine" is right | **Not fixed.** `G5-pack.md:78` still says "Ten existing test files" |

## Blocking

None.

## What I counted at the pr gate (Observed in this review)

- `data/synthetic/config/pack.json` `packVersion` is `2.7.0`. All 25 seed files carry `"packVersion":"2.7.0"` (25 of 25).
- The three CR-F017-05 pins read `2.7.0`: `specs/006-access-model/contracts/access-answer-key.schema.json:10`, and the two F-009 contracts (`access-change-answer-key.schema.json:11`, `directory-change-records.schema.json:11`).
- `sys-001.json` sha256 `e1a1dba97b4e…` and `sys-001-changes.json` sha256 `989c704dbdf0…`: both match the notes. A word-level diff against `chore/sdd-factory-setup` shows only the version (2.6.0 to 2.7.0) and the generation id (GEN-012 to GEN-013; GEN-009-R2 to GEN-009-R3). Nothing else changed in either file.
- `sys-002.json` holds 65 `itemId` entries and `sys-021.json` 80, as decision 3 step 4 requires. These seeds carry F-017's Outlook data, not the base's placeholder.
- `data/synthetic/config/directory-changes.json` differs from HEAD only in `reviewRecordId` GEN-009-R2 to GEN-009-R3. This is not a human-owned path.
- The guard behind the failing tests is real: `mocks/shared/seed-review-check.ts` refuses a directory seed with no review record. Neither `directory-review-GEN-013.yaml` nor `change-records-review-GEN-009-R3.yaml` exists under `governance/approvals/`, so those starts must fail. That is the product owner's human-only step in decision 3. It is not a defect in the code.
- Human-owned files: the differences from the base branch under `governance/` are F-017's own approval records, gate packs, analysis report and stop notes. The run did not change a rule, standard or protected file.

## Worth fixing

- **G5 pack is stale.** `governance/packs/017-outlook-mail-and-calendar/G5-pack.md` lines 3, 8, 57, 95 and 133 to 148 describe a branch at 2.5.0 with two failing tests. The branch is now 2.7.0, and the notes report 76 failing tests in 59 files that start the local system and stop at the missing GEN-013 review. Regenerate the pack from this session's runs before the approver reads it. Fix "Ten" to "Nine" at line 78 in the same pass.
- **The 76-failure figure is Inferred.** The notes say the builder read one test's message in full and counted two messages across the run. The approver should treat it as probable. Once the product owner records the two reviews, one full `npm test` shows whether any failure is not review-related.
- **No full `npm test` and `npm run build`/`lint`/`type-check` result for this session is in the notes beyond one line** (step 5 says "passed", with no counts). Add the counts when the pack is rewritten.
- `connectors/outlook-calendar/outlook-calendar-connector.ts` (502 lines) and `mocks/outlook-calendar/server.ts` (about 415 lines) are still over RD-04's 300-line target, with reasons given in "How to read this change". Carried from pass 4 and accepted at code gate decision 1.

## Assumed defaults and proposals for the approver to confirm

Unchanged from pass 4: DEC-F017-23 (1,000 ms), DEC-F017-19 (4,194,304 bytes), DEC-F017-10 (4,230 min), DEC-F017-16/17/18, D-1, D-9, D-14 to D-22, the Story 1 scenario 8 wording, and CR-F017-05 (now carried out; re-approved at G5). None contradicts an approved source or weakens a control.

## Conditions that remain for a person (decision 3, not code defects)

1. The product owner records `directory-review-GEN-013.yaml` (sha256 `e1a1dba97b4e…`) and `change-records-review-GEN-009-R3.yaml`.
2. After that, a full `npm test` passes.
3. The coordinator reviews the `sys-002` and `sys-021` seeds and the answer-key diff.
4. F-014 has merged (the base already contains it).
5. gitleaks and Spectral are run by a person (not installed here).

## Checked and found sound

- The rebase: the merge is a commit, with F-014's register and internal-people items and F-017's Outlook items both kept (notes record the order in `generate-pack.ts`).
- Pack version, pins, hashes and counts, as above.
- The earlier code-level checks in passes 2 and 3 (offline exclusion, version helpers removed, mutation checks) are carried over. The merge changed shared generator and test files, so the full run after step 1 above is what re-confirms them.
- G3 and G4 staleness for `data-model.md`, `plan.md`, `threat-model.md` and `contracts/outlook-ports.md` is expected; a person re-approves them at this gate.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `prompts/independent-review.md` | n/a | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
| `specs/017-outlook-mail-and-calendar/review/pr-feedback-4.md` | n/a | not computed |
| `data/synthetic/seeds/sys-001.json` | pack 2.7.0 | e1a1dba97b4e |
| `data/synthetic/seeds/sys-001-changes.json` | pack 2.7.0 | 989c704dbdf0 |
