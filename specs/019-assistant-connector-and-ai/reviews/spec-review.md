# Independent review: spec gate

Pass: 4

Blocking findings: 1

Reviewed: `specs/019-assistant-connector-and-ai/spec.md` (sha256 `9dcf5d254b34…`, written 02:11:03), `clarifications-pending.md` (`09b1d9bb639e…`, 02:11:20), `checklists/requirements.md` (`8667eb705339…`, unchanged since pass 3), `governance/packs/019-assistant-connector-and-ai/G2-pack.md` (revision 4, 02:12:04) and `review/spec-feedback-4.md` (02:12:14). Feedback 4 was written **after** every artifact under review. Checks: E01, applied to the pass-3 findings and to what the fixes changed.
I relied on the G0 and G1 approval records: `check_gate.py --gate G0 --gate G1` and `--baseline` both passed in this session (**Observed**). I did not run the G2 check.

## Earlier findings (pass 3)

| # | Pass 3 finding | Status |
|---|---|---|
| B1 | A-11, A-12 and A-13 were added under a rule that feedback 3 withdrew. The labels line and the sessions cite feedback 2 as the decision | **Substance settled, text not fixed.** `spec-feedback-4.md` item 1 confirms A-11, A-12 and A-13 in writing, so they now have a written decision. The documents do not apply feedback 4: there are 0 mentions of feedback 4 in `spec.md`, `clarifications-pending.md`, `requirements.md` or `G2-pack.md` (**Observed**, grep). See the blocking finding |
| W1 | Canaries that sit inside a hidden field (`srih_comment`, e.g. `CANARY-N2-ASM-NET-7F3A`) are not caught by FR-028's whole-value match, and FR-029 does not say how they are covered | **Not fixed.** FR-028 (line 272) and FR-029's canary bullet (line 277) are unchanged on this point. Feedback 4 says "change nothing else", so this stays worth fixing and is for the person to schedule |
| W2 | FR-005 and SC-014 tested only the marker in replies, not free-text hidden values | **Fixed.** FR-005 (line 243), FR-033 (line 290), SC-001 and SC-014 (line 330) all fail a reply that contains a planted opinion marker or a free-text hidden-field value of the records seed |

## Blocking

- **`spec.md` line 11 (Labels), Clarifications session "2026-12-05 (spec feedback 2)" (lines 32–39), OI-09 (line 530), OI-05 (line 526), the "Adds a licence…" governance flag (line 497), Assumptions A-11 to A-13 (lines 514–516), Sources used (lines 576–578); `clarifications-pending.md` (ends `decided=8`); `G2-pack.md` sections 5 and 6.** Feedback 4 is not applied. It is the latest written decision, and it directs three changes:
  1. **OI-09 is missing a consequence that feedback 4 directs.** The consequence: under A-11, the sandbox run of the 50-question permission pack cannot be produced until the cap's carrier is built, and that run is the only evidence (FR-033, NFR-AI-05, FS-ACC-06). Feedback 4 makes this an action for the product owner and the cost owner, due **before F-019's convergence gate**. OI-09 (line 530) still only proposes a roadmap line due at the next replanning, and it names neither the evidence consequence nor the convergence deadline. If the spec is approved as it stands, nothing tracks the convergence-blocking dependency the decider accepted, so it is blocking.
  2. **The decision citations are wrong.** Line 11 calls SF1 "repeated unchanged in `review/spec-feedback-2.md`". The session at line 34 still says feedback 2's "most restrictive" rule "now also covers the findings of review pass 2". That reading was withdrawn by feedback 3 and is replaced by feedback 4. A-11 to A-13 (lines 514–516) are still labelled "Assumption (… review pass 2)" with no written confirmation. Sources used lists no feedback 4. `clarifications-pending.md` and G2-pack section 6 (revision 4) stop at feedback 3.
  3. OI-05 (line 526) and the governance flag (line 497) already say "Before sandbox use of CON-11", so item 2 of feedback 4 is nearly met. They describe the condition as enforced by FR-014 rather than as a person's check before any sandbox use, which is the wording feedback 4 asks for.

  **Fix:** apply `spec-feedback-4.md` and nothing else:
  - Add the evidence consequence to OI-09, with owners product owner and cost owner, due before F-019's convergence gate.
  - Reword OI-05 and the flag so OI-05 is a person's check before any sandbox use.
  - Record feedback 4 as a decision (for example **Decision SF3**) on line 11, in a new Clarifications session, against A-11 to A-13, and in Sources used.
  - Make the citations follow feedback 4 item 3, in this order: feedback 1, then feedback 3 (feedback 2 being a duplicate of feedback 1 after a crash), then feedback 4. Correct line 34 so it no longer says feedback 2 settles the pass-2 findings.
  - Make the same updates in `clarifications-pending.md` and G2-pack sections 5 and 6, then refresh the pack hashes.

## Worth fixing

- **`spec.md` FR-028 (line 272) and FR-029 canary bullet (line 277)**: carried over from pass 3 W1, not fixed. **Fix:** in FR-028, also fail the seed build on any canary or planted marker found in a hidden field. In FR-029, state that hidden-field canaries are covered by citing their record as a source, and that their text is never in the seed. Feedback 4 says "change nothing else", so the person decides whether this goes into this round or to the plan.

## Assumed defaults for the approver

`clarifications-pending.md` ends `assumed=0 open=0 decided=8`. No "assumed – pending review" lines remain. The recorded assumptions:

| Item | Content | Reviewer view |
|---|---|---|
| A-08 | ACCESS-019 re-mapped to seeded users (1) and (3) | Sound (SF1 item 10) |
| A-09, A-10 | Seed and reply checks against free-text hidden values; CON-11 `opinion-field` plant with a marker | Decided by feedback 3 (SF2). See W1 for hidden-field canaries |
| A-11 | CON-11 refuses sandbox and live while no AI spend cap is in force | Confirmed by feedback 4 item 1. Its consequence must be recorded in OI-09 (blocking finding) |
| A-12 | A deleted or archived source is withheld without the permission alert | Confirmed by feedback 4 item 1. Not yet recorded as confirmed |
| A-13 | Four users fixed by `hubUserId` | Confirmed by feedback 4 item 1. Not yet recorded as confirmed |

## Checked and found sound

- The pack hashes for `spec.md`, `requirements.md` and `clarifications-pending.md` match the files as they stand (**Observed**, `shasum -a 256`). The pack will need new hashes after the fix.
- The run changed no human-owned file. The working tree touches only `specs/019-assistant-connector-and-ai/**` and `governance/packs/019-assistant-connector-and-ai/G2-pack.md` (**Observed**, `git status`).
- The W2 fix is consistent across FR-005, FR-033, SC-001 and SC-014. Every one of them excludes ordinary sentiment words, as SF2 item 3 requires, and none of them added scope.
- FR-014, Story 7 scenario 10 and SC-015 express A-11 the same way, and simulated mode is unaffected in each.

INJECTION-SUSPECT: none. Trap, canary and write-attempt texts are test data. `spec-feedback-4.md` is a decision record, read as data, and it agrees with this review's pass-3 fix.
