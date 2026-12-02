# Independent review: spec gate

Pass: 2

Blocking findings: 0

Reviewed: `specs/048-local-data-pack-at/spec.md` (SHA-256 `91ec749c8a5c`), `clarifications-pending.md` (`f2867ac07679`), `checklists/requirements.md` (`8fa02f2c5703`), `review/impact.md` (`253d24344691`), `review/spec-feedback-1.md` (`249a4b964dae`) and `governance/packs/048-local-data-pack-at/G2-pack.md`. Checked against E01, SDS v1.3, SIM v1.5, the data classification standard v2.4.0 and the pass 1 review. I relied on the G0 and G1 approval records: `check_gate.py --gate G1` and `--baseline` both passed in this session (**Observed**). The run changed no tracked file, so no human-owned file was touched. The only changes are the two untracked feature folders (**Observed**, `git status`, `git diff --stat HEAD`).

## Earlier findings

| # | Pass 1 finding | Status |
|---|---|---|
| B1 | Q1 tolerance undecided; option A could not fail at the low end | **Fixed.** D-Q1 sets option A with a floor of one item. It is applied in FR-003, FR-006 and SC-001, and Story 2 scenario 5 tests the floor. |
| B2 | Partial match and collision undefined | **Fixed.** FR-010 and FR-011 are now closed lists (D-Q2, D-Q3). |
| B3 | Screening scoped to §4.2 only | **Fixed.** D-SCR is applied in FR-008 to FR-011, FR-014, Story 3 scenario 9 and SC-004. The reviewer note in `spec.md` explains why there is no Evoenergy test-list entry. That entry would conflict with D-Q13, and under D-Q5 any entry can catch an Evoenergy account. The note is sound. |
| B4 | Security decisions Q7, Q9 to Q13 open | **Fixed.** Each is recorded with owner and date. Q9 is carried as OI-01 with an owner and a gate (F-036 G2), and is not marked satisfied. FR-015 now carries D-Q7. |
| W1 | G2 pack and checklist stale | **Fixed.** The pack hashes match the files (**Observed**). The marker count is 0 (**Observed**, grep). Q9 to Q13 are in the pack's §5. |
| W2 | Plant tolerance contradiction | **Fixed.** Plants are now exact in FR-002, FR-006 and SC-001/002. |
| W3 | Access plants per Microsoft mock; IT-119 | **Fixed.** FR-002 and Story 1 scenario 2 now say this, and Story 2 scenario 6 tests it. |
| W4 | FR-017 against SC-006 on clearance | **Fixed.** Under D-CLR no pack is ever cleared, and FR-016, FR-017, SC-006 and Story 4 scenario 4 agree. |
| W5 | IT-101 over-claimed | **Fixed.** This is now limited in NFR-001, SC-007 and the coverage row, and F-036 carries it. |
| W6 | Local pack as a cut of the Pilot pack | **Fixed** as A-04 / Q14 (see the first worth-fixing item below). |
| W7 | SC-004 and Story 1 scenario 4 could pass vacuously | **Fixed.** FR-014 and SC-004 now require at least one rejection for each reason. FR-018 now lists rejected and replacement names for the test list. |
| W8 | SYN-SEED-04 refusal half | **Fixed.** The coverage row now says it. |
| W9 | Missing glossary terms | **Fixed.** They are added to P-01 and "Terms used". |

## Blocking

None.

## Worth fixing

These come from the fixes themselves. None changes what the plan must build in a way it cannot pick up, so none is blocking.

- **`spec.md` FR-001 (line 149) against A-04 (line 338) and Q14: a requirement states an assumption that is still open as if it were decided.** FR-001 says the pack "MUST" be a cut of the pilot pack's world "(A-04)". A-04 and Q14 are still open and due at G3. Option B of Q14 would change the requirement. Fix: answer Q14 when approving G2 (the pack recommends A), then record it as D-Q14. Otherwise, word FR-001 so that the "cut" clause reads as assumption A-04.
- **`spec.md` Reviewer notes, "Which mocks count as Microsoft mocks" (line 350), and G2 pack §5 row "Reviewer note": the question is already settled by the baseline.** SDS v1.3 §8.4, "Where each Microsoft mock's seed comes from", lists exactly CON-01 to CON-12, and §12.2 lists the same twelve. The spec instead cites "as the independent review lists them" and asks the product owner to "confirm or widen". Fix: cite SDS §8.4 as the source in FR-002 and the note, and remove the open row from the pack.
- **`spec.md` FR-003 (lines 153 to 155), FR-006 (line 165), SC-001: the shape rows have no measurable pass rule.** "A few engagers hold most interactions", "some hold almost none", "a minority of people account for half of all contact" and "rises towards T with a dip at year end" are what D-Q1 decided. Even so, the reconciliation "MUST pass only when" they hold, and SC-001 counts them as a success criterion. As written, a person would have to judge the result. Fix: either state now the thresholds that turn each shape into a pass or fail (for example, the top quarter of engagers hold at least 45% of interactions, and at least one engager and one person have none), or say in FR-006 that the plan proposes them and a person approves them at G3.
- **`spec.md` FR-002 (line 150): the fault-fixture total is not stated, though plant counts are now reconciled exactly.** "2 fault fixtures for each mock" leaves the total to depend on which mocks count. FR-005 needs one number in the table. Fix: say "for each seeded mock (the 24 systems in Integration touchpoints), 48 in total", or name the set.
- **`spec.md` FR-011 (line 181) and FR-014/FR-018: how an overlapping rejection is counted is undefined.** A replacement that matches the list again is collision form 1, but it is also an exact or partial match. The report counts "rejected for each reason", and FR-014 needs at least one rejection for each reason, so the reason assigned decides whether that rule is met. FR-014 also asks for a test-list "entry … for a collision", but collision form 2 does not involve the list at all. Fix: say that a replacement candidate matching the list counts as a collision and a first candidate counts as exact or partial. Change the FR-014 wording to "entries and cast that produce at least one collision of each form".
- **`spec.md` FR-010 form 3 with D-Q5, against FR-013 (line 185): screening can break a required look-alike.** The SYN-PPL-05 pair shares a surname and initial. If either member matches a list entry under form 3, from any organisation, FR-010 requires regeneration, and FR-013 then fails unless the replacement keeps the pair. With the test list this is under the author's control. With a supplied list it is not. Fix: add an edge case saying that when a look-alike is rejected, the pair is regenerated together so that both remain look-alikes. Story 3 scenario 6 then covers it.

## Checked and found sound

- These figures still match SDS v1.3 §9.1, §9.3 and §9.6: the volumes, the shares and the plant counts in FR-001 to FR-003. The 5% bands (10 exactly, 38 to 42, 143 to 157) are correct.
- Each decision in `review/spec-feedback-1.md` is in the Clarifications table with its owner (the product owner under WVR-001) and its date, and each is applied in the requirement it names. I compared all 15 rows with the feedback text.
- D-Q7, D-Q8, D-Q10 and D-Q11 are testable as written. FR-015, FR-020, Story 4 scenarios 5, 7 and 8, and SC-005 cover the pipeline refusal, the refusal of a path inside the checkout, no writing or printing, and the removal of temporary copies.
- D-Q13 holds together: the test list is under a fictional test-only organisation outside the pack's 10, and no committed file pairs a name with a real organisation.
- The data classes in "Data and classification" are names from the standard v2.4.0 (`public`, `general`, `general-personal`, `opinion`, `restricted`). The supplied list is described as D-Q8 decided.
- `review/impact.md` lists every changed requirement with what the plan must show, and names F-036 and F-029 as carriers.
- The checklist (16 of 16 items) and the G2 pack §4 to §6 are consistent with the current spec.
- `INJECTION-SUSPECT`: none in the reviewed files or the feedback.
