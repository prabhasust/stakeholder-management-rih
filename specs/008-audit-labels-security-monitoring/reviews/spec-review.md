# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed against `governance/prompts/reviews/E01-spec-review.prompt.md` and the "Specify and clarify" list in `prompts/author-self-check.md`. This pass checks the three pass 2 blocking findings against `spec.md` (`729baa642f0b…`), `clarifications-pending.md` (`1e962e3d59a2…`), `checklists/requirements.md` (`06ed2d777b55…`), `review/impact.md` (`5f39d64332e0…`) and `G2-pack.md`, following `review/spec-feedback-2.md` (`91a98889ff5f…`). All hashes in pack §1 match the files on disk (Observed, `shasum -a 256`).

## Blocking
- None.

## Worth fixing
- **`spec.md` FR-004, US1-15, Edge Cases:** the lapse boundary is not stated. "Not approved within its requested duration" and "arrives after" leave an approval at exactly the requested minute (minute 60 of a 60-minute request) undecided, and the hub's own check (D-APR) and the mock must agree on it. Fix: say whether an approval at exactly the requested duration is in time, and add it to US1-15. The plan can also settle it, if the person records it as a proposal with an owner.
- **`G2-pack.md` §4 and Sources used; `spec.md` Sources used:** both cite "Independent review, pass 1" with hash `00f6ac65f6c3`, and §4 says a second review was "Not run". That review file was replaced in pass 2 and is replaced again by this one. Fix: regenerate the pack's review line and the hash after the person reads this pass.
- **`spec.md` D-Q11, FR-007 (carried over from pass 2, no change needed):** SIM 5.3 says "Every step is sent to the SIEM mock" without saying who sends. The decision that the hub sends it is a reasonable reading and is not a conflict with the baseline. Noted so the approver knows the baseline text is silent on the sender.
- **Carriers by decision only (carried over from pass 2):** F-011 (environment administrators), F-006 (the `record.read` administrator-role convention), F-009, F-032, F-034 and the new records feature are carriers by decision. `review/impact.md` lists each for the next replanning, and F-006's line is now there. Nothing here needs to change.

## Earlier findings (pass 2)

Blocking:
1. Q11, who sends each elevation step: **fixed**. D-Q11 records option A. FR-007, FR-025, FR-028, US1-2, US1-4, new US1-18, US4-15, the SYS-012 and SYS-011 touchpoint rows and the scope rows agree. No marker remains (Observed: zero matches for `NEEDS CLARIFICATION` in `spec.md`).
2. FR-019 against FR-027 (label class and SYS-010): **fixed**. D-OI3 decides option A. FR-019, FR-027, the touchpoint row and the data table all say `general` is approved and that the catalogue edit is a person's, before G3. Observed: `integration-catalogue.yaml` SYS-010 still lists `["security"]`, which the spec states openly as OI-3. The plan may not start until a person makes the edit. Pack §8 is corrected and no longer says Q11 is the only item that changes what is built.
3. Hub enforcement of approval rules: **fixed**. D-APR is in FR-001, FR-003, FR-004, FR-030, US1-5, US1-13, US1-15 and SC-004. Each of those scenarios now has a hub-refusal case that uses the mock fault mode "approval check off" (FR-030, P-09), and the refusal is recorded as a security event (P-07).

Worth fixing:
- D-ADM carrier F-011 exists by decision only: **carried over**, listed above.
- F-006 `detail` convention: **fixed**, new row in `review/impact.md`.

## What the fixes changed
- Scenario counts: US1 18, US2 12, US3 7, US4 17, so 54. The pack (§3), the checklist (line 37) and the spec agree. 37 FRs and 5 NFRs, each naming a scenario (Observed by reading).
- The new elevation outcome "approval refused by the hub" is in Key Entities, FR-007's step list and P-07, and raises no privilege-elevation alert (US2-12 covers only the start step).
- FR-028 now requires the mock to report each approval with group membership and arrival time, which US1-5, US1-13 and US1-15 need for the hub's check.
- Nothing was found that the fixes broke.

## Checked and found sound
- **Earlier gates**: `check_gate.py --gate G1 --feature 008-audit-labels-security-monitoring` passed (G0 included), with WVR-001 noted (Observed this session). I relied on those approval records. I did not run G2.
- **Human-owned files**: `git diff HEAD --stat` is empty. Only the feature and pack folders are untracked. The run changed no human-owned file.
- **Decisions applied faithfully**: each item in `spec-feedback-2.md` appears in the Decisions table and where it says. None was applied more widely than given.
- **Order of authority**: the brief's seed request for CON-13 and CON-14 is read against Synthetic Data Specification 8.3, and the spec says so.
- **No client name** appears in the spec requirements; "client approver" is used throughout. The one grep hit for "client name" was the FR-032 text on products, not a name.
- **Governance flags** are answered, each "yes" names its assessment, and the regulatory flag makes no applicability decision.
- **No technology choice** appears in the requirements, and no AI behaviour is added.
