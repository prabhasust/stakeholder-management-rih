# Privacy and automated-decision assessment (D12) — F-032

**Ready for review.** Drafted by the agent; the compliance owner decides (GTE-PRV-01). This document decides nothing.

## 1. Feature and purpose

Tell hub users that something happened to a record they may open: commitment reminders, position approval steps, risk
escalations and primary owner changes. The in-hub list is the one place with detail. Teams gets the kind in words and a
link to that list (FR-011). Purpose: no promise, approval or escalation is missed (FS 6.17).

## 2. Information about people

The privacy data class of `srih_notification` and `srih_notificationchoice` is `general-personal` (every row is tied to one hub
user). The access model's record kind for both tables is `business`; that is a different label (see `data-model.md` section 2).

| Item | Class | About whom | Stored where | Why |
|---|---|---|---|---|
| `recipient` | general-personal | a hub user | `srih_notification` | whose list the row is in |
| `raisedBy` | general-personal | a hub user | `srih_notification` | who caused it (never shown in an item) |
| `readOn` | general-personal | the recipient | `srih_notification` | read mark (P-01) |
| Teams choice per kind | general-personal | a hub user | `srih_notificationchoice` | FR-015 |
| Teams recipient identifier (directory object id) | general-personal | the recipient | sent to Teams, not stored by CON-04 | address the message (OI-02) |
| Escalation contacts | general-personal | hub users | F-023 setting, reused | FR-004 |

No stakeholder's name, no record content, no opinion field, no comment and no sensitive field is stored or sent
(FR-011). Work-related information only (P8).

## 3. Who sees it, and where

The recipient only, in the hub, and only while they may open the record (RS-48; FR-010). Administrators see settings and
counts only (NFR-RF-03). Teams shows the kind in words to the recipient.

## 4. Where it goes

Inside the client's tenant: Dataverse (SYS-006) and Teams (SYS-003), both in Australia once recorded (OI-03). Nothing
goes to an outside person or organisation (FR-009, P19).

## 5. Automated-decision relevance

No scoring, ranking or profiling of a person. Recipients are chosen by fixed rules from the record (owner, approver,
contacts). No AI writes notification text or seed text (FR-013): the AI flag is No. The causer sees a count of
recipients left out, never who.

## 6. Individual rights and notice

- **Find, correct, export (DC-10, NFR-PRV-05)**: `srih_notification` rows where the person is `recipient` or `raisedBy`,
  and their `srih_notificationchoice` rows, are added to the procedure (task in `tasks.md`; Story 6 scenario 11, T-LIST-11).
  Correction means changing a choice; rows are events and are not edited.
- **Notice (DC-11, NFR-PRV-06)**: the notice gains "the hub keeps the notifications sent to you, whether you read them,
  and your Teams choices".
- **Retention**: list window `notification.listRetentionDays`, **Proposal** 30 days (P-01). The window hides; it deletes
  nothing. Store retention of the rows is for the compliance owner (OI-F032-RETENTION).

## 7. Open questions for the compliance owner

| ID | Question | Recommended default |
|---|---|---|
| PA-01 (OI-F032-RETENTION) | Store retention period of `srih_notification` rows. Decided by the compliance owner, before sandbox | Until decided: hide entries from the list after 30 days and delete nothing (no deletion job is built; it would be a service use the catalogue does not list) |
| PA-02 | May the recipient's directory id go to Teams (`general-personal`, SYS-003 lists `general`)? | Yes, as OI-02; the catalogue owner corrects SYS-003 |
| PA-03 | Ring-fenced scopes for "in-hub only" | `["retail-facing"]` (OI-F032-RESTRICTED) |
| PA-04 | REG-003 privacy by design applies? | Yes (spec candidate rows) |

## 8. Decision (compliance owner only)

Not decided.

## Sources used

As `plan.md` "Sources used".
