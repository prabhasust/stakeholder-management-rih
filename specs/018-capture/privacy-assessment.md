# Privacy and automated-decision assessment (D12) — F-018 Capture

**Ready for review.** Drafted by the agent for the privacy and compliance owner, who decides (GTE-PRV-01). It covers
calendar matching and capture as NFR-PRV-01 asks; the privacy review is signed before pilot go-live.

## 1. What is processed, and why

| Data | Purpose | Kept? | Source |
|---|---|---|---|
| One chosen email's reference, people (name, work email), subject, received time, attachment list | Propose an interaction the user confirms | Yes, in the capture item, owner-only | FR-001, FR-004, FR-019 |
| One chosen or matched meeting's reference, people, subject, times | As above | Yes, as above | FR-008, FR-011, FR-038 |
| Message body, meeting body | Shown beside the review only | **No** (read live as the user) | FR-019, P20 |
| Attachment content | Stored as a document of the confirmed interaction | Only in SharePoint after confirm; references while waiting | FR-021, FR-024 |
| Pasted notes | Turned into an interaction by the user | Yes, `noteText`, opinion, column-secured | FR-025, FR-042, DC-08 |
| Opt-in decisions, with the team scopes and levels held at the time | Know whether the calendar may be read | Yes, never edited (older ones archived), owner-only | FR-006, R1; DEC-F018-27 |
| Read point | Not miss or repeat a meeting | Yes, discarded at opt-out | FR-007, FR-009 |
| Rate records | Show the user their own capture rate | Yes, owner-only, nothing about the meeting | FR-027 |

## 2. Data minimisation (Proposal unless marked Source)

- References, not content: the hub keeps message and event ids only (P20; Source: FR-019).
- No body of any email or meeting is kept (Source: FR-011, FR-019).
- At most 25 people per item; the rest only counted (DEC-F018-15). The user is listed like any other participant,
  because they are proposed on the interaction (FR-004).
- An attachment is named on the item by a short hash of its reference and a cut name; no content. Files that do not
  fit the confirm write are held only as those hashes until their references are written (data-model §9.2).
- Matches to register people are worked out at each open, never stored (Source: FR-004).
- The shared identity is a SHA-256 hash, so no sender domain or address is kept on the record (ADR-F018-06).
- Dismissal empties every value except status, source type, source reference, user, time, scope and sensitivity
  (Source: FR-017).
- Rate records hold no meeting subject, time or person (Source: FR-027).

## 3. Choice and notice

- Calendar matching is **not switched on** until the security lead records yes to DEC-F018-27: until then it reads no
  calendar and writes no opt-in record (data-model §3.1). The rest of this section applies once it is.
- Calendar matching is **off** until the user turns it on (Source: FS-CAP-02; P-02). One action turns it on or off.
- **R1 (Decided, G2)**: the newest decision wins; an older "on" never turns matching back on; when no readable record
  exists, the hub records "off" first. Opt-out stops reads at once and discards the read point (Source: NFR-PRV-03).
  An "on" also stops counting when the user's access has changed since they gave it (data-model §3).
- Notice shown before opting in (exact text, `contracts/capture-screens-ui.md` §3): "Calendar matching reads your own
  calendar's meetings: the subject, times, and attendees' names and work emails. It offers meetings with known
  stakeholders in your capture inbox after they end. Private meetings are never read. You can turn it off at any time."
- Private, confidential and personal meetings are never read, offered or stored (Source: FS-CAP-05).
- No calendar is read while the user is not signed in (Source: Q2).
- People in the email or meeting (government officials, colleagues) are not told by the hub; the hub learns only what
  the user chose to save or what is in their own calendar. **Decision needed**: whether a collection notice for
  external people is required (compliance owner).

## 4. The capture rate (profiling a named staff member)

The rate is a measure of one staff member's work. It is shown **only to that user**; no door returns another user's,
a team or an overall figure (Source: FR-027, DC-05). Per-user figures for S&E leads and team figures wait for this
assessment and F-031 (OI-08). **REG-004** (automated-decision transparency) is a candidate; the compliance owner
decides whether it applies.

## 5. Opinion notes

Pasted notes and stakeholder views are `opinion` (DC-08): shown only with the column profile, masked otherwise, never
in a list, count, message, event or log, and each read writes one access-log entry, refused if it cannot be written
(Source: FR-042, NFR-PRV-04). A user without the profile cannot add notes (Source: FR-025).

## 6. Retention

No approved source sets how long a New capture item may wait. This feature sets **no expiry** (Assumption A-03; OI-04,
compliance owner, before G7). A leaver's items are shown to nobody; their fate is F-009's leaver process (A-07).

## 7. "None lost" exceptions (NFR-AVL-11)

1. An attachment whose email is deleted before it is stored is lost; the user is told on the interaction (Q5).
2. A waiting reference the user can no longer read is never stored, and nobody can be told (FR-024; P-19).
Both go to the privacy and compliance owner (threat model R-04).

## 8. Automated decisions

None. No AI runs in F-018 (Q4). Calendar matching is a fixed rule (an attendee's work email equals that of an external
person the user may open); it only proposes. Nothing reaches the hub's records until the user confirms (Source:
BRU-02, FR-018). The build-time writing of pack text by the coding agent is synthetic and under WVR-002.

## 9. Regulatory candidate rows (not decided here)

| Row | Why it may apply | Decides |
|---|---|---|
| REG-001 | Ring-fencing of capture records and surfaces | Compliance owner |
| REG-002 | Australia only; SYS-002/SYS-021 residency not yet recorded (F-017 OI-03) | Compliance owner |
| REG-003 | Privacy by design for mailbox and calendar reading | Compliance owner |
| REG-004 | Per-user capture rate | Compliance owner |
| REG-009 | Prohibited data never enters (synthetic pack; no identifiers) | Compliance owner |

## 10. Decisions needed

| Item | Owner | By |
|---|---|---|
| Sign the privacy review of calendar matching and capture (NFR-PRV-01) | Privacy and compliance owner | Before pilot go-live |
| Accept the two "none lost" exceptions | Privacy and compliance owner | G5 |
| REG-004 for the capture rate; OI-08 | Compliance owner; product owner | F-031 |
| Retention of waiting items (OI-04) | Compliance owner | Before G7 |
| Notice to external people in captured mail and meetings (DEC-F018-26) | Privacy and compliance owner | Before G7 |
| One-event read without opt-in (DEC-F018-05, OI-09, OI-11) | Security lead; privacy and compliance owner | G3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md`, `data-model.md`, `contracts/capture-screens-ui.md` | this stage | current hashes in `governance/packs/018-capture/G3-pack.md` §1 |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
