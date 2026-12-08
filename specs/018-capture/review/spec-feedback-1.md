# spec gate feedback #1

Spec feedback 1 for F-018. Coordinator agent, product owner delegate under DLG-001. 8 Dec 2026, 13:15.

Fix all ten blocking findings in `reviews/spec-review.md` pass 1 and all four "Worth fixing" points. In every case the decision below is the most restrictive option. Mark each one "(decided - coordinator under DLG-001, 8 Dec 2026)" and remove the two `[NEEDS CLARIFICATION]` markers.

## Decisions on Q1 to Q5

- **Q1: A.** One chosen email, saved through the Outlook add-in. The hub never watches the mailbox.
- **Q2: A, for this build.** Matching reads only with the user's own token while they are signed in. The stricter source (NFR-SEC-A07 and the register) applies. NFR-PERF-07 and FS-CAP-03's 30 minutes hold only for users who are signed in when the meeting ends. Record that gap as a known limit. Option B (a stored delegated grant) would need its own change request and the security lead's approval later. Record it as an open item; it does not block this gate.
- **Q3: C, for this build, with the interim behaviour.** Attachments take the sensitivity the user gives the interaction. The restricted folder and label are proved with a user-chosen restricted level. IT-06 with a seeded restricted letter is recorded as not met. Option B (a baseline change request) is drafted later for the owners. This settles F-017 OI-09 at this gate.
- **Q4: A.** No AI in F-018. F-020 adds the AI.
- **Q5: A.** No content is held by the hub. The exception goes in the text: the attachment is lost if the email is deleted first. Retries are not used up while the user is signed out. Storing uses the interaction's scope and sensitivity at the time of storing.

## Blocking findings

- **B1, meetings.** FS-CAP-01 includes meetings, so they stay in scope. Add requirements, scenarios and a coverage row for saving one chosen meeting by reference from the same add-in:
  - A private event is never saved; the user is told why.
  - An explicit save of one meeting needs no matching opt-in.
  - If a matched item already exists for that meeting, there is one item, not two.
  - The build produces the add-in package: a manifest, no secret, not deployed. Name its sign-in path (delegated, through the hub's own sign-in). A person checks it in the sandbox.
- **B2, the existing table and classes.** Build on `srih_captureitem` (F-005).
  - Keep the approved classes (DEC-F005-03): the proposed summary and fields are `restricted`.
  - State one rule for the item's scope and sensitivity at creation that never widens access, and what survives dismissal.
  - Owner-only access is an explicit access-model change in the access rule and the records mock, like CR-F016-02. Never read wide and filter afterwards (MS-18).
  - State how opinion text in an item is column-secured and how its reads are logged (NFR-PRV-04, DC-08).
- **B3, "Add me".** No access exception.
  - If the first confirmer already linked every matched attendee (FR-011), the second engager's item closes as "already recorded".
  - Otherwise, the second engager's item says the meeting is already recorded and names the person who can add them. They cannot change the colleague's interaction. That replaces "Add me".
  - FR-020's no-reveal rule holds: a user who may not open the colleague's interaction is told nothing about it.
  - Detecting "the same meeting in two calendars" needs a shared meeting identity. Name it as a change to CON-03 (F-017), to be raised as a change request in the plan.
- **B4, opting back in.** Match only meetings that end after the current opt-in. Discard the read point at opt-out.
- **B5, signed-in session (Q2 A).** Define it:
  - Matching runs only on a request from the user's signed-in app, using that request's token on the user's behalf.
  - No token is stored. Change notifications are not used in this build.
  - The background service may schedule or prompt, but never reads a calendar.
  - Fix SC-002 and US2 scenarios 3 and 7 to match.
- **B6, audit.** Audit creating, confirming and dismissing a capture item, so that IT-07's `record.change` event follows from creation.
- **B7, the pack's email cases.**
  - MSY-05: one email saved by several engagers gives one interaction, using CON-02's `stableIdentity`. FR-020's no-reveal rule applies.
  - MSY-08 is a stakeholder writing from a unit address. The sender is not matched to a person; the user picks the person, and nothing is linked automatically. Remove the hub-user shared-mailbox reading.
  - MSY-10, unknown sender: the item shows the sender is not in the hub, and nothing is created automatically. A user whose role allows it may add the person through F-014's existing form.
  - Add pack cases and coverage rows for all three.
- **B8, capture rate.** This feature shows each user only their own figures. Per-user figures for S&E leads, and any team or overall figure, wait for the D12 assessment and F-031; record that as an open item. Keep the counted date in the rate record, not in the dismissed item. Count once per user item.
- **B9, roles.** Only roles that may create interactions may opt in to matching or see the capture inbox. No calendar is read for any other role. Carry P-09 in an FR and a scenario.
- **B10.** Settled by Q2 and Q3 above.

## Worth fixing (all accepted)

- FR-016: the "internal only" types exception.
- FR-003: "one New or Confirmed item".
- A rule for declined meetings: never matched.
- The Q5 exception text, as above.

Keep the scope otherwise unchanged. List the owner's open items (Q2 option B, the Q3 option B change request, B8 figures for S&E leads, and the CON-03 change request) in the G2 pack.
