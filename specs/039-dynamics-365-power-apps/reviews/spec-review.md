# Independent review: spec gate

Pass: 3
Feature: F-039 `specs/039-dynamics-365-power-apps` (spec.md SHA-256 `8e0acd978bf1`)
Review prompt: `governance/prompts/reviews/E01-spec-review.prompt.md`, plus the "Specify and clarify" items in `prompts/author-self-check.md`. This is a later pass under `prompts/independent-review.md`. It checks whether the pass 2 finding is fixed, checks what the fix changed, and raises a new finding only if it is blocking.
Earlier gates: `check_gate.py --gate G1` and `--baseline` both passed in this session (**Observed**). I relied on those records. I did not check G2 because it is the gate under review.
Human-owned files: the run changed none. `git status` shows only the untracked feature folder and its pack folder (**Observed**).
Feedback 2: `review/spec-feedback-2.md` (SHA `73203cb94b77`) differs from feedback 1 only in its heading (`diff`, **Observed**). It holds no person's decision on the pass 2 finding. The author settled that finding under the feedback's "anything else: most restrictive, record as an assumption" rule, as assumption A-09 (Q9). The spec says this openly in its Clarifications section, Q9, A-09 and the G2 pack.

Blocking findings: 0

## Blocking
None.

## Worth fixing
These come from the A-09 fix itself (text changed in this round). None of them changes what gets built while A-09 holds, so none is blocking. The approver should still read the first one.

- **FR-013 third bullet, A-09, OI-01 row ("Closing OI-01 is an entry condition for G3: the plan does not start while it is open")**: no control enforces this condition. `governance/gates/gate-catalogue.yaml` has no G3 control for it, and `check_gate.py` checks only the G2 approval before the plan stage. Once G2 is approved, the sdd driver can start the plan with OI-01 still open. That would put the builder back in the pass 2 ambiguity. **Fix:** either the approver holds the plan run until the catalogue entries exist, or the spec adds a plain stop instruction to FR-013: "the plan stage stops with a G01 note if `integration-catalogue.yaml` still shows `data_classes: []` or a placeholder location for SYS-015, SYS-024 or SYS-019". Until then, treat it as a manual check (like any `review_only` control).
- **FR-013 third bullet and A-09, fallback case**: the spec sends the work back to G2 only for "OI-01 closes with no class approved (option C)". It says nothing about these partial outcomes:
  - classes are approved, but OI-01 (b) leaves SYS-015 or SYS-019 with a placeholder or a location outside Australia, so CON-19 or CON-21 is still refused at enable;
  - classes are approved for some of the three targets and not others.

  In either case the Story 1, 3 and 5 data-flowing scenarios still cannot pass. **Fix:** widen the trigger to "if, after OI-01, any of SYS-015, SYS-024 or SYS-019 still has no approved class or no recorded Australian location, the spec returns to G2 for that connector's scenarios."
- **FR-013 ("tested as a fail-closed check"), FR-032 and A-08 against A-09**: if the plan cannot start until OI-01 is entered, the build always runs against the updated catalogue. So the "while OI-01 is open" results can never be built "against the catalogue version in use", as FR-032 and A-08 describe. They can only be tested against a test copy of the target entries with empty classes and a placeholder location. **Fix:** say in FR-013 and FR-032 that the fail-closed check runs against test fixtures for the target entries (empty `data_classes`, placeholder location), not the live catalogue file. Then simplify A-08, because the answer key is built once against the post-OI-01 catalogue.
- **Story 5, "Expected results and OI-01" note**: it says scenario 6 "holds in both states". But scenario 6 also expects "the same request through the backend-for-frontend works". For CON-19 and CON-21, while enabling is refused, that request does not work. **Fix:** move scenario 6 into the "needs an enabled connector" list for CON-19 and CON-21. Alternatively, say that only its "direct call fails" half holds while OI-01 is open.

## Pass 2 findings: fixed or not fixed
| Pass 2 finding | Status | Where |
|---|---|---|
| B1 The data-flowing scenarios of Stories 1, 2, 3 and 5 contradict FR-013 while OI-01 is open, and nothing says whether the plan waits for OI-01 | **Fixed, as an assumed default (option a)**. FR-013 now says closing OI-01 is a G3 entry condition. Each affected story has an "Expected results and OI-01" note giving its result in both states. SC-001 and the scope rows for IT-69, IT-116, IT-117 and NFR-INT-07 apply "once OI-01 is entered". Option C sends the spec back to G2. This is not a person's decision. A-09 asks the product owner to confirm it or pick option b at G2. That is the right channel under the review rules | FR-013; Stories 1, 2, 3, 5 notes; SC-001; scope rows; A-09; Q9; OI-01 row |

Pass 1 findings were all fixed at pass 2. I re-checked that the A-09 change did not undo any of them: FR-006, FR-008, FR-018, FR-025, FR-028, FR-034 and SC-006 are as pass 2 found them.

## Assumed defaults for the approver
| Item | Default applied | Source conflict? |
|---|---|---|
| A-09 / Q9 | Closing OI-01 (catalogue data classes for SYS-015, SYS-024, SYS-019, and locations for SYS-015, SYS-019) is a G3 entry condition. Data-flowing scenarios are the expected results once it is entered. Only fail-closed results apply while it is open. Option C returns the spec to G2. Alternative: option b, build with OI-01 open and IT-69, IT-117 and NFR-INT-07 deferred | None found. It strengthens a control and adds no scope. It is not enforced by any gate control (see the first "worth fixing" item) |
| A-08 | The answer key records expected results per catalogue version and is rebuilt when OI-01 is entered | None. It partly overlaps A-09 (third "worth fixing" item) |

OI-01 itself stays open for the architect, compliance owner and catalogue owner. It is correctly recorded as an open item, not a `[NEEDS CLARIFICATION]` marker, as both feedback files instruct. No line marked "(assumed - pending review)" remains in `spec.md` or `clarifications-pending.md` (grep: 0 in each).

## Checked and found sound
- **G2 pack hashes.** The SHA-256 values for `spec.md`, `checklists/requirements.md` and `clarifications-pending.md` in `governance/packs/039-dynamics-365-power-apps/G2-pack.md` match the files now (**Observed**).
- **Sources used.** The hashes given for `spec-feedback-2.md` (`73203cb94b77`) and the pass 2 review (`24b82054beda`) match the files present before this review replaced the latter (**Observed**).
- **Q9 text is accurate.** The Clarifications section says feedback 2 repeats feedback 1 word for word. `diff` confirms this, apart from the heading.
- **Consistency of the A-09 change.** FR-013, A-09, the OI-01 row, Q9 in `clarifications-pending.md`, `review/impact.md` (rows on lines 18 to 20 and 30 to 31), `checklists/requirements.md` and the G2 pack all state the same condition and the same option C fallback.
- **Story notes.** Each note has the correct both-states scenarios:
  - Story 1: scenario 3 (unsupported operation refused, no mock call).
  - Story 2: scenarios 2 to 4 (role refusal, unsupported action, canary).
  - Story 3: no scenario holds in both states, and the note correctly says nothing is handed on.
  - Story 5: the exception is scenario 6, raised above.
- **Story 2 while OI-01 is open.** "A call the role allows succeeds with every field held back" fits SYS-024's recorded "Australia geography" location and empty `data_classes`. Enabling CON-20 is not refused, and the held-back result matches FR-013.
- **Scope table.** IT-116 is "in", with its refusal side holding in both states. NFR-INT-08, NFR-ARC-02, SIM-MCK-11 and IT-49 stay "in" against the catalogue as it stands. The NFR-INT-07 row names its return-to-G2 path. Option (b) was not chosen, so no row needed to change to "deferred".
- **Unchanged.** For text that did not change, the pass 1 and pass 2 "Checked and found sound" items still hold:
  - baseline citations with versions;
  - catalogue facts in FR-013;
  - the SIM-MCK-11 extension to placeholder locations;
  - out-of-scope reasons;
  - no technology choices;
  - glossary handling;
  - the AI, cost and privacy flags.
