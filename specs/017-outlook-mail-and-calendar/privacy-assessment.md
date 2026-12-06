# Privacy and automated-decision assessment (D12): Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3). Drafted by the agent; the compliance owner decides.** Triggered by the spec's governance flags: the feature reads a mailbox and a calendar (NFR-PRV-01 names calendar matching). It is not a decision: approving G3 does not sign it.

## 1. What personal information is handled

| Data | About whom | Class | Kept by F-017? | Source |
|---|---|---|---|---|
| Sender and recipient names and work emails | Government officials, hub users | general-personal | No (passed to the caller) | FR-003; BRU-13 |
| Message body and attachment content | May be about anyone | sensitive at most | No | FR-003, FR-004; Q3 |
| Event subject, times, location, body | Hub user and attendees | general-personal at most | No | FR-007; Q3 |
| Attendee name, work email, response | Attendees | general-personal | No | FR-007 |
| Private, confidential, personal events | Hub user | never returned | No | FR-008; Q5 |
| Opt-in state | Hub user | passed in, not kept | No (F-018 keeps it) | FR-010; decision 2 |
| Seed and answer-key people | Invented cast only | synthetic | Repository only | FR-038; A-09 |

## 2. Purpose and minimisation

- Mail: one message the user chose to save, read once per save; no mailbox listing (Q1). The save is the user's consent to that one read.
- Calendar: own events only, only while the user is signed in and opted in; private, confidential and personal events skipped by every route; attendee detail limited to name, work email and response.
- Nothing is stored by the connectors; storing a capture item is F-018's and its assessment covers that.

## 3. Automated decisions, scoring and profiling

None in F-017: no score, rank, sentiment or opinion about a person is made or kept. Matching attendees to known stakeholders (F-018) and AI capture (F-020) are assessed in those features.

## 4. Rights and controls

| Right or control | How F-017 supports it | Owner |
|---|---|---|
| Opt-in and opt-out (NFR-PRV-03) | Every calendar call carries the opt-in state; `opted_out` refused; subscription removed on opt-out (P-06 failure path) | F-018 holds the record |
| Own account only | `/me` paths; delegated token only | Security lead (permission approval OI-01) |
| Transparency | The connector specifications and mock descriptions state what is read and what is left out | Tech lead |
| Residency | Target processing location must be Australia before enabling (OI-03) | Architect |

## 5. Risks for the compliance owner

| ID | Risk | Proposed treatment | Decision needed |
|---|---|---|---|
| PR-01 | Calendar reads with no user present are wanted later (FS-CAP-03's 30 minutes) | Not built (Q2); source conflict OI-08 | Security lead, before F-018 |
| PR-02 | A restricted letter can arrive by email in real use, while SYS-002 is approved to `sensitive` only | Dropped by the class filter if marked; IT-06 unmet (OI-09) | Catalogue owner, product owner |
| PR-03 | Large attachments may hold more personal data than needed | `readAttachment` refuses content above a 4 MiB ceiling (**Proposal** value, DEC-F017-19; architect confirms before G5); F-018 decides what it stores below it | Architect |
| PR-04 | The reference of a deleted private event is passed on by a change read | Only `eventRef` and `changeType`, the same data a `deleted` notification carries (DEC-F017-21) | Security lead (confirm before G5) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
