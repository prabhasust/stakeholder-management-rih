# Independent review: spec gate

Blocking findings: 6

Pass: 1

Ready for review. Verdict: **Not ready for approval as it stands** (6 blocking). Reviewed `spec.md` (`be0d3701d659`), `clarifications-pending.md`, the G02 draft and the G2 pack, following E01 and the specify list in `prompts/author-self-check.md`.

## Blocking

- **B1. `spec.md` Clarifications Q1, OI-01; `clarifications-pending.md` Q1 and last line.** Q1 is a conflict between approved sources (NFR-INT-08 with the catalogue, against FS-ASK-05 and IT-16). `prompts/clarify-headless.md` step 3 says such a question is left open with a `[NEEDS CLARIFICATION]` marker. The spec applied a default and reports `assumed=5 open=0` with no marker. OI-01 is also due "Before G5", although the answer decides what is built and whether the feature is useful at all. Fix: the product owner and architect choose A, B or C at this gate and the choice is recorded. Until then, carry the marker, report `assumed=4 open=1`, and refresh the pack.

- **B2. `spec.md` FR-007, Story 2 scenario 6, "Data and classification".** There is no rule for deciding which data class a reply carries, so the builder must invent the control.
  - The merged F-019 contract (`specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml`, `x-data-class-rule`) marks `answerText` and every source title and link as `restricted`. Read field by field, as NFR-INT-08 is written, FR-007 blocks every answer.
  - Under the Data Classification standard, any record in a ring-fenced scope is `restricted` (`retail-facing` in the seeded settings).
  - Whether an interaction source counts as `general-personal` because it has attendees, or because the answer text or a title names a person, is not said.
  - The question text is "treated as up to `restricted`" yet is read from SYS-018, whose approved classes are `general` and `sensitive` ("sent to or read from").
  - The claim that option A is reversed "with no code change beyond the class list" is unsupported until this rule exists.

  Fix: state how a reply's class is derived (for example from each source's sensitivity, scope and record type, and how names in text or titles count), that an unknown class is blocked, how this relates to F-019's field labels, and how the incoming question is treated.

- **B3. `spec.md` FR-001, FR-007, FR-009, FR-010, Story 3.** The controls apply only to calls made to the new interface. Nothing stops an assistant using the user's token on the hub's other routes. **Observed**: `services/bff/src/auth/auth-decision.ts` checks scope, guest status, groups and role, not which client the token was issued to. The identity mock sets `azp` to the web client on every user token (`mocks/identity/token-claims.ts`). An assistant could call F-019's ask route (no data-class filter, no approved list, no assistant identity logged) or a register write route (creates or changes records). That breaks MS-37 ("only through its assistant interface"), FS-ASK-06 and the brief. Fix: add a requirement and scenario that a token issued to an assistant client is accepted by CON-18 only, and every other hub route refuses and logs it. Test it against the ask route and at least one write route. Require the assistant's identity to come from the verified token, never from a header or body the caller sets.

- **B4. `spec.md` FR-010, Q2, "Actors and access".** FR-010 puts Microsoft 365 Copilot on the approved-assistants list in this build. SYS-018 is `not_approved`, and MS-29 requires NFR-AI-11, NFR-AI-12 and an E09 review first, none of which exist. Q2 contradicts itself: "In simulated mode the list holds the assistant client mock's identities only", then "Microsoft 365 Copilot is listed". The Actors table also lets the hub administrator edit the list "through the existing settings", with no requirement for a recorded approval, a refusal for other users, or a log entry. So one settings change approves a local agent. Fix: the list holds mock identities only, and Copilot is added by a person once the approvals are recorded. Either the list is not editable at run time in this build, or a change is administrator-only, needs the approval reference, and is logged with old and new value (as F-019 FR-018 does for the AI switch). Add a scenario for it.

- **B5. `spec.md` Requirements and scope coverage: connector obligations for CON-18 are missing.** SIM §3.2 makes CON-18 a connector, and F-019 carried these as FR-011 to FR-015 for CON-11. F-029 has no requirement for:
  - a written connector specification (SIM-CON-02);
  - a contract file that the mock client also reads (SIM-CON-03);
  - contract tests, a data class filter test and the other SIM-CON-08 tests (with SIM-MCK-10 and IT-48: fail if the client mock **receives** a field of an unapproved class);
  - one mode setting, with live refused in every simulation environment (SIM-MCK-08, IT-41, IT-42);
  - the processing location record (SIM-MCK-11, IT-49);
  - certification before live (SIM-CON-09, NFR-INT-12).

  SIM §3.6 says every connector is also covered by IT-40 to IT-42 and IT-47 to IT-49. The data class filter test is the proof of FR-007, and nothing requires it. Fix: add these requirements with scenarios and coverage rows, or mark each one not applicable to an inbound connector with the reason.

- **B6. `spec.md` FR-006, FR-017, Story 1 scenario 1, Story 2 scenarios 1 and 4, SC-001 to SC-003.** The tests can all pass while proving nothing. FR-017 sets no minimum number of questions that return a real answer through the interface, that cite a canary, or that span scopes and sensitivity levels. Canaries sit only in restricted or ring-fenced items, which FR-007 replaces with the fixed message. SYN-EXT-03 also bars restricted and opinion content from wider-backend items. A set of 5 write refusals, 5 out-of-scope questions and 10 "ask in the hub" replies meets every count. NFR-AI-05 asks for zero leaks across 50 questions and four user types, but only the 20 CON-18 questions are run on this new AI surface. Fix: run F-019's 50 × 4 permission pack through the interface as well (F-028 FR-010 did so for the pane). Require minimum counts in the CON-18 set of fully answered replies, "ask in the hub" replies by cause, canary-sourced questions and mixed-scope questions, with a test that fails if any is short. State how SYN-EXT-03 applies.

## Worth fixing

- `spec.md` FR-015, OI-05: the "ask in the hub" reply is a new outcome, but the spec does not say what the AI query entry records for it (outcome value, records used), or whether a restricted source that was never delivered is logged as read (F-019 FR-007, F-006 FR-016). OI-05 lists only the new assistant field. FR-015 also drops the request identifier that F-019's entry holds.
- `spec.md` FR-012: the sandbox conditions leave out the AI spend cap (NFR-AI-09, F-019 FR-014 and A-11), which the cost flag says "still gates sandbox". Add it.
- `spec.md` edge cases: restate the limit (F-019 contract: question of 1 to 2,000 characters), as the self-check asks for numbers.
- `spec.md` A-03: "extra context is ignored" differs from the hub's contract rule that undeclared properties are refused. Choose one and test it. The edge case has no requirement behind it.
- `spec.md` NFR-004, Story 5 scenario 6, P-01: nothing in this feature can observe either. "No longer than the Ask pane, apart from the interface's own checks" is not testable. Twenty questions against a mock is not a long speed run, so measure it here, or drop the first clause and name the later pass as the carrier.
- `spec.md` scope coverage: add rows for SYN-EXT-01 to 05, NFR-INT-13 and NFR-SEC-L03 (a failed source check through the interface should raise the same alert). The SIM-CON and SIM-MCK rows follow B5.

## Assumed defaults for the approver

| Item | Default | Reviewer's view |
|---|---|---|
| Q1 data classes | Replace the reply with "ask in the hub" | Not an assumable default (B1); rule incomplete (B2) |
| Q2 approved callers | List as a hub setting; mocks and Copilot | List is right; Copilot entry and change control are not (B4) |
| Q3 question count | 20 in the Local pack | Sound (SYN §8.3); composition too loose (B6) |
| Q4 asking assistant logged | Yes, new field | Sound |
| Q5 text kept by the other assistant | Hub keeps none; compliance owner decides before sandbox | Sound |
| A-01, A-02 | Reuse F-019 and F-028; four seeded users | Sound |
| A-03 | Only the question text is used | See Worth fixing |
| A-04, A-05 | No new rate limit; placeholder access fields on write attempts | Sound for simulated mode |
| P-01 | Speed measured later | The owner instruction is not recorded in the repository; confirm it here |

## Checked and found sound

- `check_gate.py` for G0 and G1, and `--baseline`, pass.
- The four file hashes in the G2 pack match the files. The count of 20 "(assumed - pending review)" mentions is right.
- Catalogue SYS-018 is quoted correctly: `not_approved`, `general` and `sensitive`, signed-in user, read-only at MVP.
- The current `sys-018` seed is as described: pack 2.10.0, 5 write attempts and 2 fault fixtures.
- CON-18, IT-16, IT-119, SYN §8.3 (20 questions), SYN-SEED-01 to 06, SYN-KEY-06 and MS-29 and MS-37 match their sources.
- Read-only behaviour on the interface itself, no outbound call to another assistant, and simulated mode only are stated and testable.
- Nothing brings in a customer CRM, media tools or an external portal.
- Governance flags are answered, each "yes" names an assessment, and no flag decides whether a legal obligation applies.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | Draft | `be0d3701d659` |
| `specs/029-assistant-interface-for-other/clarifications-pending.md` | Draft | `7f3299315445` |
| Baseline documents, as listed in `BASELINE-MANIFEST.md` | FS v1.5, NFR v1.5, SIM v1.5, SYN v1.3 | `--baseline` passed |
