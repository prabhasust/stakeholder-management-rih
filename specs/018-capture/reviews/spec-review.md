# Independent review: spec gate

Blocking findings: 10

Pass: 1

Reviewed: `specs/018-capture/spec.md` (`f7e9cc1fe60c`), `clarifications-pending.md`, `checklists/requirements.md` and `governance/packs/018-capture/G2-pack.md`, against E01 and the specify list of `prompts/author-self-check.md`. B10 needs only a person's decision. The author can fix the others.

## Blocking

- **B1. A meeting cannot be saved from Outlook (spec.md US1, FR-001, coverage row FS-CAP-01).** FS-CAP-01 says "a user shall save an email **or meeting** to the hub in one click". The spec covers email only and marks the row "Covered". A user who has not opted in to matching has no way to capture a meeting from Outlook. No requirement says the build produces the Outlook surface either. FR-026 does that for Teams, but nothing does it for Outlook, and the touchpoints table and flags omit it. Fix:
  - Add requirements and scenarios for saving one chosen meeting by reference. Cover private events, whether opt-in is needed, and duplicates with a matched item.
  - Require the Outlook add-in or action package (no secret, not deployed) and name its sign-in path.
  - If meetings are to be left out, mark the row Partial and ask the product owner to decide.

- **B2. The capture item ignores the table and classification that already exist (FR-001, FR-017, FR-019, A-02, "Data and classification").**
  - `packages/canonical-model/schemas/capture-item.schema.json` (F-005) already defines `srih_captureitem`. It **requires `scope` and `sensitivity` on create**. NFR-SEC-D03 and DC-01 require the same.
  - The spec's item has neither. FR-019 limits it to the FS 5.2 list, and FR-017 removes "every other value". Nothing says which scope an item gets when matching creates it for a user in two scopes.
  - The schema classes the proposed summary and fields as `restricted` (DEC-F005-03, a decision under DC-02). The spec calls these fields "New" and lowers them to `general-personal`, `general` or `opinion`.
  - "Private to its user" is not something scope and sensitivity give. F-016 needed an access-model and mock change to make drafts owner-only (CR-F016-02). The spec asks for no such rule, and MS-18 forbids filtering after a wider read.

  Fix: state the item's scope and sensitivity at creation and what survives dismissal. Keep the approved classes, or raise a change. Require owner-only enforcement in the access rule and records mock, as an explicit access-model change. State how opinion text in an item is column-secured and its reads logged (NFR-PRV-04, DC-08).

- **B3. "Add me" cannot work as specified (FR-020, US4, SC-007).**
  - It changes a colleague's confirmed interaction. FS 2.2 and F-016 FR-014 and FR-019 let an Engager update only "own and shared" interactions. The spec neither grants an exception nor says the interaction is "shared".
  - CON-03 returns only a per-calendar `eventRef` and `seriesRef` (`connectors/outlook-calendar/port.ts`, F-017 FR-007). Nothing identifies the same meeting in two calendars, and the interaction holds only a source type and link. This needs a connector and data change that the spec does not name.
  - FR-011 pre-fills every matched attendee, so the first confirmer may already have linked the second engager. "Add me" would then add a duplicate link.

  Fix: state the narrow access rule (only an attendee holding their own item for that meeting, only their own internal link) for the security lead to approve. Require a shared meeting identity as a CON-03 change. Say what happens when the user is already linked.

- **B4. Opting back in can read meetings from the period the user had opted out (FR-007, FR-009).** FR-009 recovers changes "from the last point read, with none lost". Nothing discards that point at opt-out, and nothing stops meetings that ended before opt-in from being offered. This weakens D5, NFR-PRV-03 and DC-07. Fix: match only meetings that end after the current opt-in. Discard the change point at opt-out. Add an opt-out then opt-in scenario with a meeting in the gap, expecting no read and no item.

- **B5. The Q2 interim does not say what "signed-in session" means (FR-009, US2 sc. 3 and 7, Actors "Hub background service", SC-002).** D18 and the IT-07 scenario run matching as a background `tick`. The interim forbids any stored grant or offline token, so a background job has no user token. A change notification arrives with none either. The plan could hold the user's access token in the background service, or match only while the hub is open. These are very different builds with different security and 30-minute results. Fix: say what triggers a read (for example, only a request from the user's open hub tab), whether any token may outlive that request, and how IT-07's `tick` obtains one. Reword the 30-minute claim to match.

- **B6. Creating and dismissing capture items is not audited (FR-001, FR-008, FR-017; US3 sc. 5).** The IT-07 scenario file expects `siem_event: record.change` for engager01 and has no confirm step. The event therefore follows from creating the item. The spec attaches it to confirm only, and FS-ACC-08 requires every change to be logged. IT-07 would fail while SC-002 passes. Fix: require an audit and security event for item creation and dismissal, and add it to US2 sc. 3 and SC-002.

- **B7. The pack's email cases are misread and one is missing (A-06, FR-035, US9).**
  - "Shared inboxes" (SYN §12.2) is SYN-MSY-08, "**Stakeholder** writing from a shared inbox", 8% of government emails. The spec reads it as the hub user's shared mailbox and tests a refusal. The real case, a government sender using a unit address, has no behaviour and no data.
  - SYN-MSY-05: the same email reaches several engagers, and "tests one interaction, not several". The spec gives each saver a separate item, so two interactions result. CON-02 already returns a `stableIdentity` shared by every copy.
  - SYN-MSY-10 (unknown sender, "new person?" prompt) is neither covered nor ruled out.

  Fix: add requirements, pack cases and coverage rows for MSY-05 and MSY-08, with no-reveal rules like FR-020's. Cover MSY-10 or put it out of scope with the carrying feature.

- **B8. The capture rate contradicts item privacy and loses the data it needs (FR-013, FR-017, FR-027, US8).**
  - FR-013 says items and their counts are visible to no one else, the S&E lead included. US8 has S&E leads reading per-user matched and confirmed figures "the access rules allow". No access rule for these figures exists, so who sees a named person's rate is undecided.
  - The rate is "for a date range", but a dismissed item keeps no meeting date. Its "time" is not defined.
  - "Overall" does not say whether a two-attendee meeting counts once or twice.

  Fix: state who may read per-user and overall figures, or limit this feature to the user's own figures until the D12 assessment and F-031. Keep the counted date in the rate record, not in the dismissed item. Define the overall count.

- **B9. Which roles may use capture is contradictory (FR-001, FR-006 against "Actors and access", P-09).** FR-006 lets "each user" opt in. The actors table says Executive, Approver and Compliance Reviewer cannot confirm, calls opt-in "open", then proposes hiding the inbox from them. Administrators have "no access". No FR or scenario carries P-09, so the build could read calendars for people who can never use the result. Fix: put the role rule into FR-001, FR-006, FR-013 and FR-025 with a refusal scenario, and mark it as a default for the approver.

- **B10. Two decisions are due and not made (FR-009 Q2, FR-023 Q3).** `docs/roadmap.md` (F-018 line) and F-017 OI-09 require OI-09 to be settled by this spec gate. OI-08 (Q2) blocks only matching with no user present. Fix: at approval, the product owner and catalogue owner record A, B or C for Q3. The security lead records A or B for Q2, or accepts the interim for this build. Then remove the two markers.

## Worth fixing

- FR-016: "no external person" is stated as a refusal. F-016 FR-021 and FS-DM-02 allow it for "internal only" types. Add the exception.
- FR-003 says one item per message per user. The edge cases create a second item when a dismissed email is saved again. Say "one New or Confirmed item".
- FR-008, US2 sc. 8: declined meetings have no rule, although SYN §8 row 3 (cited) lists declines and CON-03 returns the response.
- Q5, FR-024, SC-008: the Clarifications text says "None is lost", yet a deleted email loses the attachment (NFR-AVL-11 says "none lost"). State the exception for the approver to accept. Say that time signed out does not use up retries, and that storing uses the interaction's scope and sensitivity at the time of storing.
- FR-021, FR-030: F-007 FR-035 can return "label not applied". Say what the user sees and how it is retried, so it is not shown as stored correctly.
- FR-021: F-017 returns inline images as files. With "all ticked by default", signature logos become documents. Say inline images start unticked or are left out.
- FR-009, NFR-002, "Calendar matching state": say that opt-in, the stopped-user list, change points and waiting attachment references survive a restart. DEC-F012-02 (durable stores) is still open, and A-02 names only items and opt-ins.
- FR-025: the existing `proposedSummaryAndFields` field holds 4,000 characters, which 500 words plus the other proposals can exceed. Flag the schema change, and say where in the hub a user pastes notes.
- US6 sc. 3: F-016 FR-023 lists source types email, calendar event and document. "note" is a change to F-016. Say so.
- FR-026: FS 9.7 (via NFR-UX-06) puts "Capture" in the phone bottom bar and quick log as the first action. `BottomBar.tsx` reserves the place. Require both.
- US3 sc. 8, FR-032: the picture states leave out "Add me", "Not stored yet", a note item, the paste form and the profile opt-in. The profile page (S20) does not appear to exist in `apps/web`. Say this feature builds it.
- FR-033: it cites F-016 FR-029 but drops "served by the one start command" and "run by the access probe". FR-028 also omits the canary sweep (F-016 FR-011). Add all three, and a canary or access plant for capture items.
- FR-036: SYN-KEY-02 (marked Covered) also lists role per person, interaction type, topics, sentiment, decisions, commitments, scope and sensitivity.
- Coverage table: no row for NFR-INT-06, NFR-INT-11, BRU-12, D20, NFR-AI-11 or NFR-AI-12, all cited. The G2 pack's "every baseline ID cited has a row" is not true. FS-AIG-06 (capture works with AI off) also deserves a row.
- US7 sc. 2: add what happens when Teams single sign-on fails (no partial access, clear message).

## Checked and found sound

- `check_gate.py --baseline` and `--gate G1` pass.
- The four hashes in the G2 pack match the files. There are 27 "assumed - pending review" lines and 2 markers, as the pack says.
- FS-CAP-02, 04, 05 and 09 are carried with testable scenarios. The AI parts of FS-CAP-06 and 07 are marked Partial to F-020.
- Manifest decision 1 (nothing saved before a person confirms) is applied. Decisions 4 and 5 are applied in FR-037.
- Another user's message reference is refused with the same answer as a missing one, as the roadmap note asks.
- Hidden people are never revealed in proposed matches.
- Attachments go through CON-05 only, with no label call from capture.
- Governance flags are answered, none decides whether a legal obligation applies, and nothing sends outside the organisation or brings in out-of-scope functions.
- The Q2 source conflict is quoted accurately from D12, D19, NFR-SEC-A11, NFR-SEC-A07, the permission register and SIM §3.2.

## Assumed defaults for the approver

| Question | Default | Note |
|---|---|---|
| Q1 | User's own "Save to Hub" on one email | Sound, but see B1 (meetings, Outlook package) |
| Q2 (open) | Reads only in the user's signed-in session | Most restrictive. Needs a definition (B5) |
| Q3 (open) | Attachments take the user's chosen level | IT-06 as written stays unmet (B10) |
| Q4 | No AI in F-018 | FS-CAP-07's AI proposal waits for F-020 |
| Q5 | Keep references only and re-read from the mailbox | A deleted email loses the attachment |
