# Independent review: spec gate

Pass: 5

Blocking findings: 0

Reviewed: `specs/019-assistant-connector-and-ai/spec.md` (sha256 `af7864da241b…`, 02:13:31), `clarifications-pending.md` (`7f0544378779…`, 02:13:48), `checklists/requirements.md` (`8667eb705339…`, unchanged), `review/impact.md` (02:14:10) and `governance/packs/019-assistant-connector-and-ai/G2-pack.md` (revision 5, 02:14:45), against `review/spec-feedback-4.md` (Decision SF3). Checks: E01 and `prompts/author-self-check.md` (specify and clarify), applied to the pass-4 findings and to what the revision-5 fixes changed.
I relied on the G0 and G1 approval records: `check_gate.py --gate G0 --gate G1 --baseline` reported `GATE CHECK PASSED` in this session, with waiver WVR-001 noted (**Observed**). I did not run the G2 check.

## Earlier findings (pass 4)

| # | Pass 4 finding | Status |
|---|---|---|
| B1 | Feedback 4 not applied: OI-09 lacked the sandbox-evidence consequence; decision citations wrong; OI-05 not worded as a person's check | **Fixed.** (1) OI-09 (spec line 538) now carries the item for the product owner and cost owner, "before F-019's convergence gate", naming FR-033, NFR-AI-05 and FS-ACC-06. Pack §5 line 79 and `clarifications-pending.md` Q9 match. (2) Line 11 defines SF1, SF2 and SF3 in feedback order 1, 3, 4. It treats feedback 2 as a duplicate, which is confirmed: `diff` shows only the heading differs. Line 34 no longer says feedback 2 settles the pass-2 findings. A new session (lines 49–55) records SF3. A-11 to A-13 (lines 522–524) are marked "confirmed by Decision SF3 item 1". Sources used lists feedback 4 (`316aa96af9a5`, matches the file). (3) OI-05 (line 534) and the licence flag (line 505) now say "a person's check before any sandbox use of CON-11", and FR-014 is named as an extra control. All **Observed** by grep and reading. |
| W1 | Hidden-field canaries (e.g. `CANARY-N2-ASM-NET-7F3A` in `srih_comment`): FR-028 / FR-029 do not say how they are covered | **Not fixed**, as SF3's "change nothing else" required. Carried below for the person to schedule. |

## Blocking

None.

## Worth fixing

- **`spec.md` FR-028 (line 280) and FR-029 canary bullet**: carried from pass 3 / pass 4 W1. FR-028 fails the seed build on a planted marker or a "free-text hidden-field value". It does not say whether a canary that sits *inside* a hidden field must stay out of the seed, or how FR-029's "every canary" coverage is met for such canaries. **Fix:** in FR-028, also fail the seed build on any canary found in a hidden field. In FR-029, state that hidden-field canaries are covered by citing their record as a source, and that their text is never in the seed. This can be settled at this gate or carried to G3 as a plan item.
- **`G2-pack.md` §4, line 42, item (b)**: lists "FR-005 / SC-014: also fail a reply containing a free-text hidden-field value" as **not applied**. That is wrong. It was applied in revision 4 (pack §6 line 107; spec FR-005 line 251; SF2 item 3), and pass 4 marked it fixed. The approver could be misled into thinking a control is missing. **Fix:** drop item (b), leaving only the FR-028 / FR-029 canary item.
- **`G2-pack.md` §4, line 41**: the review history stops at pass 3 and does not mention pass 4, whose one blocking finding revision 5 answers. **Fix:** add a sentence on pass 4 (1 blocking, the application of feedback 4; 1 worth-fixing, W1 carried).
- **`spec.md` Sources used, line 588**: cites `reviews/spec-review.md` as "pass 3" with hash `3101849224d1`. That hash is the pass-4 file (**Observed**), and this pass replaces it. **Fix:** label it pass 4, or refresh it to this file when the pack is next touched. This is documentation only.

## Assumed defaults for the approver

`clarifications-pending.md` ends `assumed=0 open=0 decided=9`, and `spec.md` has no "assumed - pending review" lines (pack §4, consistent with the files). The remaining assumptions, all now confirmed in writing or recorded under SF1's most-restrictive rule:

| Item | Content | Reviewer view |
|---|---|---|
| A-08 | CON-11 access plant re-mapped to seeded users (1) and (3) | Sound; most restrictive under SF1 "anything else" |
| A-09, A-10 | Seed and reply checks on planted markers and free-text hidden values; new CON-11 `opinion-field` plant | Decided by SF2. See the W1 canary gap |
| A-11 | CON-11 refuses sandbox and live while no AI spend cap is in force | Confirmed by SF3. Its consequence (no sandbox permission evidence until the cap's carrier exists) is tracked in OI-09, due before convergence |
| A-12 | Deleted or archived source withheld without the permission alert | Confirmed by SF3 |
| A-13 | Four test users fixed by `hubUserId` | Confirmed by SF3 |

The decisions SF1 to SF3 were written by a coordinator agent acting for the product owner under an overnight delegation. Approving G2 is the product owner's confirmation of that delegation (pack §7).

## Checked and found sound

- Pack hashes for `spec.md`, `requirements.md` and `clarifications-pending.md` match the files (**Observed**, `shasum -a 256`). The feedback-file hashes in Sources used match too.
- Revision 5 changed no requirement, acceptance scenario or success criterion. The edits are limited to the labels line, Clarifications, A-11 to A-13 labels, OI-05, OI-09, the licence flag and Sources used, as SF3 directs. FR-005, FR-014, FR-028 and SC-014 read as they did at pass 4.
- FR-014, Story 7 scenario 10, SC-015, OI-05 and the licence flag agree. Simulated mode is unaffected. Sandbox and live are refused while no cap is in force, and a person also checks before any sandbox use.
- `review/impact.md` records SF3 and the convergence-gate item consistently with the spec and pack.
- The run changed no human-owned file. The working tree touches only the feature folder and `G2-pack.md`. `.specify/memory/constitution.md`, `governance/standards/graph-permission-register.yaml` and `prompts/implement-guardrails.md` differ from `main` but not from the run's base `335fc20`, so the run did not touch them (**Observed**, `git diff`).
- No `[NEEDS CLARIFICATION]` markers. Touchpoints are cited by `SYS-` / `CON-` ID. Governance flags are answered, and each "yes" names its assessment.

Verdict: Ready for human decision.

INJECTION-SUSPECT: none. Trap, canary and write-attempt texts are test data. The feedback files are decision records, read as data.
