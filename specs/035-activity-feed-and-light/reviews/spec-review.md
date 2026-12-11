# Independent review: spec gate

Pass: 1

Blocking findings: 0

## Blocking
- None.

## Worth fixing
- `spec.md`, Governance flags, row "Scores, ranks, profiles or records opinion about a person" (answered No): the feature stores what each staff member reads ("Noted" marks, shown to the author with name and time, Story 4 sc. 3, FR-020), follows and mentions. That is a record of staff behaviour. The row and the G2 pack (section 5, last paragraph) say the privacy reviewer "may" include it, but the spec does not decide whether a D12 privacy assessment applies. Fix: state that the answer is No for scoring and opinion only, and ask the approver at G2 to decide whether a D12 assessment is needed for staff-activity records.
- `spec.md`, Story 1 sc. 3 and FR-029 case 1: the 30-day window has no defined precision. "Exactly 30 days ago is listed" does not say whether this is 30 x 24 hours back from the request time or Canberra calendar days, or what T means in the test. The boundary cases (30 and 31 days before T) will be hard to assert the same way twice. Fix: name the reference instant and time zone in FR-001.
- `spec.md`, FR-026 against A-02 and Key Entities (Feed item): FR-026 says as a MUST that follows, mentions and marks live in SYS-006. FS 6.20 says "no new place where data is stored". The spec reads that as "the existing system of record", which is an interpretation of a baseline sentence. The approver should confirm it at G2, not find it at plan. Fix: list it in the G2 pack's assumptions table with its owner.
- `spec.md`, FR-020 against Story 4 sc. 3: FR-020 limits "Noted by" to colleagues "who may still open the record"; the scenario omits this. Fix: add the condition to the scenario and a case to FR-029 case 7 (a noter who later lost access).
- `spec.md`, Scope coverage row "F-051 first spec FR-008, FR-010, FR-011, FR-013, FR-020": the covering list reads "FR-004, FR-021, FR-028, FR-022, FR-004", with FR-004 repeated. Fix: tidy the list.
- `spec.md`, Story 3 sc. 3 and FR-029 case 6: a picked colleague is active at pick time, so "no longer a hub user" can arise only from a stale or direct request. Fix: say how the pack builds that case (a leaver in the cast).
- `spec.md`, Story 1 sc. 11 and NFR-001: the 95% load figure could be met on tiny data. Fix: name the user with more than one page of items (FR-029 case 9) as the measured case.

## Checked and found sound
- Gate check G1 passed. Pack hashes for `spec.md`, `checklists/requirements.md`, `clarifications-pending.md` and `.specify/feature.json` match the files (Observed, `sha256sum`).
- 0 `[NEEDS CLARIFICATION]` markers (Observed, grep). Q1 to Q5 each have a recommended default marked "assumed - pending review". None contradicts an approved source, weakens a control or adds scope, so none is blocking.
- FS-SOC-01 to 06 (`governance/baseline/functional-spec.md` lines 452 to 457), S21 and FS 6.20 are carried into FR-001 to FR-022 with their acceptance wording. NFR-PERF-02, NFR-PERF-08, NFR-INT-13, NFR-PRV-06, NFR-UX-07 and NFR-UX-10 exist as cited.
- FS-SOC-05 is read strictly: opinion fields are never shown, even to column-profile holders (A-05). This is stricter than the baseline, not looser.
- Scope and out-of-scope are clear (F-032, F-031, composer, Home row, other record kinds). No customer CRM, media tools or external portals. Nothing is sent outside the organisation (FR-015, FR-017, FR-022).
- Integration touchpoints are given by ID: SYS-006/CON-08 used; SYS-002/CON-02 and SYS-003/CON-04 stated as not used.
- AI, ring-fencing and regulatory flags are Yes with their assessments named. The spec does not decide that any obligation applies.
- No technology choices appear in the requirements.
- New terms are listed as proposed for the glossary; none collides with an approved entry (Observed, grep).
- Every requirement has a scenario or success criterion. Edge cases cover two-record items, archived, soft-deleted, leavers, a rise in sensitivity, markup in names and the five fault modes. FR-029 and FR-030 cover the pack and the answer key, which is kept out of the hub. Existing pack items are protected.
- This run changed no human-owned file (Observed, `git status`: only the feature and pack folders are new).

## Assumed defaults for the approver

| Item | Default | Contradicts a source? |
|---|---|---|
| Q1 | Only the feed parts FS-SOC-01 to 06 and S21 need | No |
| Q2 | Mention carries no free text | No |
| Q3 | Notice inside the hub only; no Teams or mail | No |
| Q4 | FR-003 change kinds; no opinion or sensitive text shown | No (stricter than FS-SOC-05) |
| Q5 | Author sees who noted; others see only their own mark | No |
