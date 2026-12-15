# Privacy and automated-decision assessment (D12) — F-033

**Ready for review.** Drafted by the planning agent; **the compliance owner decides**. Synthetic data only in this
build.

## 1. What the feature does with personal information

- Loads people, organisations, interactions and links from the old ARIA files and the S&E contacts spreadsheet
  (one-off migration, steward-driven).
- Lists a user's own OneNote pages and, on confirmation, creates an interaction and stores the page as a document.
- Records knowledge-transfer sessions with a transcript document and (after F-020) AI-suggested records that a
  participant must accept, edit or reject.
- Exports a list the user can see to a workbook in the user's own OneDrive and refreshes it on request.

## 2. Personal information involved

| Item | Class | Where it goes | Kept |
|---|---|---|---|
| Name, role title, organisation, work contact details of stakeholders | `general-personal` | staging rows → records; exports | as F-014 records; staging rows with the batch (§6) |
| Interaction history (date, subject, attendees) | `general` / `sensitive` | staging → records; never exported if `sensitive` | as F-016 |
| Spreadsheet comments, status colour | possibly opinion | **not read into the hub** (DEC-F033-05) | never |
| OneNote page text | `general`, `sensitive`, `opinion` | read on open; stored as a document only on confirm | as F-007 documents |
| Transcript text | as the session's sensitivity | document store | as F-007 documents |
| Opinion values in proposals | `opinion` | column-secured fields only | as F-014 |
| Exported list rows | `general`, `general-personal` only (Q5 interim A) | the user's own workbook | the user's file; outside hub retention (§6) |

## 3. Purpose and lawful basis

Relationship management with government stakeholders in their professional capacity (BI 1.0). The migration moves
existing records into the hub; OneNote import and sessions capture knowledge already held by staff. **Source**: spec
FR-001, FR-017, FR-027, FR-030. Lawful basis is recorded by the compliance owner (not decided by the agent).

## 4. Automated decisions

None. Matching proposes; a steward acts on every ambiguous case; automatic rejections (left, outside scope, required
field missing, interaction incomplete) are reported in the reconciliation and do not change any held record. AI
proposals (held until F-020) are suggestions that a participant must decide. Manifest decision 1 (no automatic AI
mode) applies.

## 5. Minimisation

Unmapped columns discarded before storage and named only by header; OneNote by reference until confirmation;
dismissed items keep status and reference only; exports limited to two classes with left-out columns named in
`SRIHAbout`; connectors keep no copy and log no content.

## 6. Retention and deletion

Staging rows are kept with their batch so the reconciliation can be re-read; the retention period is F-036's
(PROPOSAL: until 90 days after sign-off; **decision DEC-F033-17, compliance owner, G3**; interim: kept, not deleted, as
the most restrictive choice for audit). Exported workbooks are the user's files: the hub cannot delete them; the
`SRIHAbout` sheet states that the copy is a point-in-time extract and who made it.

## 7. Individuals' rights

Access and correction through the hub's records (F-014). An exported copy is not updated automatically; correction in
the hub reaches it on the next refresh.

## 8. Risks and decisions for the compliance owner

| Id | Item | Interim |
|---|---|---|
| DEC-F033-17 | retention of staging rows after sign-off | kept with the batch |
| Q5 | classes allowed in exports | interim A: `general`, `general-personal` |
| RR-02 | exported files outside hub control | logged, alert above 500 rows, no automatic refresh |
| OI-03 | residency of SYS-005 and SYS-022 | simulated only until confirmed |

## Sources used

As `plan.md` "Sources used".
