# Independent review: pr gate

Blocking findings: 3

Pass: 2. **Blocked.** The code fixes from pass 1 are in. What still blocks is the closing round that pr feedback 1 put off until F-016 merges. Followed `E06-code-review.prompt.md`. Reviewed `846554c` plus the three uncommitted files, as they stood about 11:35 on 8 Dec. All evidence is simulated mode.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| B1: the tree does not start on pack 2.13.0 | **Not fixed** (B1) |
| B2: no secret scan | **Partly fixed**: scanned to `87653c5` only (B2) |
| B3: screenshots out of date | **Not fixed** (B3) |
| B4: clearing note cut short | Fixed |
| Retired role said "wrong side" | Fixed |
| Escalated list had no sensitivity badge | Fixed |
| A retried create could make a second risk | Fixed where the new id is known. If the store write itself gives no answer, it cannot be (declared in the notes) |
| Ending a relation to a hidden record | Fixed |
| Owner filter button said "Save" | Fixed |
| `EscalationLevel` declared three times; missing space | Fixed |
| G5 pack does not match the files | **Not fixed** (below) |
| FR-031 Home card not built | Fixed (T101) |
| Test-first gap | Proof run recorded; the P10 gap is still yours to accept |

## Blocking
- **B1 (High). `data/synthetic/config/pack.json` (2.13.0); `tasks.md` T018, T091:** the delivered tree still does not start. **Observed:** `tests/system/risk-home-card.test.ts` stops with "The seed GEN-018 has no review record yet" and both cases are skipped. So the system, access and browser behaviour, including this round's Home card, retry and hidden-relation fixes, has only been shown on a temporary 2.11.0 pack (builder's notes). Fix: after F-016 merges, merge the base, finish T018, have a person write `directory-review-GEN-018.yaml` and `change-records-review-GEN-009-R8.yaml`, then run the full `npm test` and the browser set (T091) and review again.
- **B2 (Medium). `tasks.md` T089; G5 pack section 5:** the secret scan stops at `87653c5`. Everything from pr feedback 1 came later, and T089 is now ticked. This review was refused permission to run gitleaks. Fix: a person scans `87653c5..<merge head>` and any uncommitted file with `.gitleaks.toml`, and records the result.
- **B3 (Medium). `G5-pack.md` section 7; `evidence/screens/`; `tasks.md` T098 (FR-030, SC-010):** the pictures predate the three screen fixes, the final F-051 merge and this round. There is no picture of the Home "Open risks" card, and nobody but the builder has checked it. Fix: after B1, run `RISK_SHOTS=take npm run test:e2e -- risk-screenshots`, compare each screen with its target, and update section 7.

## Worth fixing
- **Stale approvals (expected; re-approve at this gate).** **Observed** with `check_gate.py --gate G4`:
  - G3 is stale for `plan.md`, `quickstart.md`, `contracts/risk-answer-key.schema.json` and `contracts/risk-screens-ui.md`.
  - G4 is stale for `tasks.md`, which has the Phase 13 tasks as well as ticks.
  - Also, this branch changes two files in F-051's G3 record: `specs/051-design-system-families-for/data-model.md` and `contracts/families-ui.md` (CR-F023-06).
- **Medium. `governance/packs/023-risk-and-escalation-register/G5-pack.md`, `G6-pack.md`:** do not approve from these. Apart from its header, the G5 pack still says FR-031 is not met (sections 4 and 6), gives old task counts and hashes, and has no results for this round. The G6 pack still reports the card as missing. `traceability.md` does not list T101. Fix: refresh all three in the closing round.
- **Low. `apps/web/src/features/risks/risk-home-card.ts:12` (new):** when the counts are cut off, Home says "Add a filter to narrow it", but the card has no filter. Fix: on Home, say to open the risk register.
- **Low. `services/bff/src/api/risk-link-doors.ts` `hiddenRecordProblem` (uncommitted edit):** it now repeats the table mapping that `relatedTableOf` in `risks/risk-page.ts` holds. Two copies can drift. Fix: export and reuse the one function, or say why not.
- **Low. Working tree:** two source files and the notes are not committed. Fix: commit them before the base merge, leaving out `test-results/debug-t016.txt`.

### For the approver to decide
- **CR-F023-06 (status "Proposed").** The Home grid is now 5 × 5 and carries **no trust facts**. F-051 FR-041 says a card's trust facts come from the read's reply, and F-051's test dropped a grid without them. The card shows counts and no record, and no facts are made up. Approving confirms that a count grid is outside that rule.
- **Test-first gap (Constitution P10):** T030, T067, T068, T072 and T077. The proof run shows the tests can fail, not that they were written first.
- **"Hub user" names:** the cause is in F-014's start-up sync and is not changed. The screenshot run now syncs first, so the pictures will show names that a freshly started local system does not show until the sync runs.
- **Spec wording:** SC-011 says "0 counts" where the card, as Story 2 scenario 6 asks, shows no count. FR-030 still says "type strip" (DEC-F023-15).
- **Traceability** fails for FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 and FS-SOC-03 (read in the packs, not rerun).

## Checked and found sound
- **Home card (FR-031):**
  - It reads the register's own matrix door as the signed-in user, so counts are taken after access filtering.
  - A user with no open risk gets the empty state, with no number or link.
  - Each cell has a count, band words and a token colour.
  - Its tests compare all 25 cells for each seeded user and check that a hidden risk changes nothing (read; the system test could not run).
- **Counted:** the answer key has 230 entries, 186 as in pass 1 plus 44 Home entries, one for each of the 44 seeded users. Seed data did not change after pass 1; the answer key and its generation log did.
- **Retry fix:** the kept id is per user and key, access and input checks still run first, and the test counts the stored risks.
- **Hidden relation:** checked before the version, with the same 404 as a missing entry, and nothing is written.
- **Clearing note:** kept whole, refused before sending, with focus back on the note.
- **Protected files:** since pass 1, nothing under `governance/` changed except this feature's G5 and G6 packs. Nothing under `prompts/`, `.github/` or `.claude/`.
- **Run in this review (Observed):**
  - Build, lint and type check pass.
  - 121 risk, Home and answer-key tests pass in 13 files.
  - Both bundle-size tests pass.
  - The one system suite tried fails (B1).
- **Not run here:** full `npm test`, browser, system and security suites, residency, Graph scopes, secret scan.

## Assumed defaults for the approver
| Default (`implementation-notes.md`) | Effect |
|---|---|
| Final pack version is 2.13.0 | Needs the GEN-018 and GEN-009-R8 reviews |
| The 1 to 5 scales have built-in words | Client scale names would be a later change |
| The sensitivity badge shows on Sensitive as well as restricted risks | Matches other record headers |
| "Risk" is added to quick create, and the register has "See escalated risks" | Two extra ways in |
| An escalated risk still offers "Close risk", then says to clear first | The refusal is explained |
| A link made from a risk page has link type `mentioned` | As the pack's risk links |
