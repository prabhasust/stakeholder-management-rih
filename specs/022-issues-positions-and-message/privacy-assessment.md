<!-- id: D12 | version: 2.4.0 | owner: compliance-owner | stage: specify,plan | status: draft -->
# Privacy and automated-decision assessment (D12): F-022

**Status**: Draft. The compliance owner decides (GTE-PRV-01). This document decides nothing. Sections 1 to 6 are drafted
by the author; sections 7 and 8 are the compliance owner's. Describe fields, never real people. Under WVR-001 the
product owner holds the compliance owner role until 2027-03-31; the decisions below that plan gate feedback 3 records
(8 Dec 2026) are marked **Decided**.

## 1. Feature and purpose
- **Feature and requirement IDs**: F-022; FR-001 to FR-038, NFR-001 to NFR-004; FS 6.7; SYS-006 / CON-08.
- **Why information about people is needed**: the hub records who is involved in an issue and in what role
  (FS-POS-02, FS-POS-08), the state of play of an issue, and which staff wrote, approved, returned or discarded a
  version of a position (separation of duties, BRU-05, FS-ACC-08).
- **Why it is triggered**: the spec governance flag "Scores, ranks, profiles or records opinion about a person" is
  **Yes, to confirm**. F-022 adds no score, rank or opinion field. But (1) the state of play is free text shown on a
  named person's record page (FR-006), and (2) an issue of type "sensitivity" may concern a person.

## 2. Information about people

| Field | About whom (stakeholder / staff) | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Link person → issue or position with one role | invented stakeholders (synthetic) | general | Yes: who is involved and in what role | FS-POS-02, FS-POS-08 |
| State of play (`issue.stateOfPlay`) | may mention people | **sensitive** (**Decided**, PA-1) | Yes; field hint "where the issue stands, not views about a person" | FR-001, FR-006 |
| Issue description | may mention people | sensitive | Yes | FR-001 |
| Position wording, title, type | no | sensitive (wording), general | Yes | FR-010 |
| Interaction linked to an issue | the meeting's people | general | Yes | FR-002 |
| Return reason record (`srih_positionreturn`) | may mention people | sensitive | Yes: audit of a return | FR-038 |
| Return comment (`returnComment`) | may mention people | sensitive | Yes | FR-017, FR-038 |
| `authors`, `audience`, `submittedBy`, `approvedBy`, `returnedBy`, `discardedBy`, `retiredBy` | hub users (staff) | general-personal | Yes: work details only (DC-06) | BRU-05, FS-ACC-08 |

Confirm none is in the prohibited class (FS-DM-07): ☑ none of these fields is a customer, premises, metering, health or
life-support item or an identifier of a person. (Author's reading; the compliance owner confirms in section 8.)

## 3. Who sees it, and where

| Field | Screens | Search | Reports | Exports | Notifications | AI answers | Logged? |
|---|---|---|---|---|---|---|---|
| Person links | issue and position pages, record pages (users who may open both ends) | by role filter over visible links | none in F-022 | as F-006 export rules | none (F-032 later) | assistant, as the user's own access (SCK-06) | not text; reads of restricted records are logged by F-006 |
| State of play | issue page; person and organisation pages (FR-006), only where the viewer may open the issue; **not masked** | keyword search in the issue's access | none | as F-006 | none | **yes today**, under each user's access (the assistant configuration excludes only `srih_description`); **if state of play is ever masked, the assistant configuration excludes it too** (CR-F022-12) | restricted reads only, no text |
| Issue description | issue page, masked without the column profile | masked | none | masked | none | excluded from the assistant | as above |
| Position wording and title | approved: anyone who may open the position; open version: its audience only | approved current version, and the audience's open version | none | as F-006, draft audience applies | none | **current approved version of an approved position only** (SCK-08; configuration 1.1.0) | no wording in any log entry |
| `returnComment` | owner and authors only | not searchable | none | not exported | none | **never** (kept out of the assistant's knowledge) | no text |
| Return reason record | **no signed-in user** (**Decided**, PA-4: through simulated and sandbox runs) | none | none | none | none | **never** | creation only, no text |
| Authors, audience, decision fields | page viewers for approved versions; the audience only for open ones | not searchable | none | as F-006 | none | not given | decision events as `positionEvent`, no wording |

## 4. Where it goes

| Store, log, service, connector target or model | Processing location | Retention |
|---|---|---|
| `srih_issue`, `srih_position`, `srih_positionversion`, `srih_link` (F-005) and the two new tables `srih_issueinteraction` and `srih_positionreturn` (ADR-F022-06; **both listed for the DC-10 carrier**) | SYS-006 Dataverse, Australia geography (REG-002; NFR-ARC-02); the mock on loopback in this build | **REG-006**: as F-005 and F-008; seven years for audit. Return reason records are audit records and are never edited or deleted |
| Access log (`positionEvent`, no wording) | as F-006 | seven years |
| Assistant (F-028) | Australia only; configuration 1.1.0 limits what it may draw on | as the assistant's own settings (F-028) |
| Build-time content writer | outside the hub boundary, synthetic content only, **WVR-002 and manifest decision 4 cover F-022's build-time content**; a named person reviews the generated wording before use (`data-model.md` §9.3) | none: no hub data is sent |

## 5. Automated-decision relevance
Does the feature score, rank, profile, classify or suggest something about a person? ☑ **No.** No AI writes, scores or
approves anything; a person approves every version (baseline decision 1). The "current approved version" rule decides
which wording the assistant (F-028) and briefs (F-030) may quote; it is a source rule, not a decision about a person.
The questions of the "if yes" table do not apply.

## 6. Individual rights and notice
- Opt-in and opt-out (where mailbox or calendar is read): not applicable; F-022 reads no mailbox or calendar.
- User notice updated (NFR-PRV-06): ☐ **Open**, owned by the compliance owner; the notice should say that the hub keeps
  who worked on, approved or returned a position and a state of play of each issue. Not built by F-022.
- Find, correct and export procedure covers the new records (NFR-PRV-05): ☐ **Open** for the compliance owner.
  Proposed: issues, positions, versions and links are found and corrected through the hub's own screens and the
  register's procedure; **a return comment cannot be changed by anyone** (RS-26: the record is never edited), so a
  correction is made **by appending a row** (PA-4, below), never by editing the original.

## 7. Open questions for the compliance owner

| # | Question | Owner | Answer | Date |
|---|---|---|---|---|
| PA-1 | Does free-text state of play on a person's page amount to recording opinion about that person (REG-003)? Should it be added to `access.hiddenFields`? | Compliance owner | **Decided (plan gate feedback 3)**: state of play stays `sensitive` and is not masked, which the data standard allows (its own example of `sensitive` is state of play on an issue; only `opinion` fields are masked). Added: the field hint "where the issue stands, not views about a person"; the settings-flip test (T-REC-01); and the AI path: if it is ever masked, the assistant configuration excludes it too (CR-F022-12; E09-W3) | 8 Dec 2026 |
| PA-2 | Is REG-004 applicable (To confirm in the overlay)? | Compliance owner | Not decided here | — |
| PA-3 | Confirm `returnComment` as `sensitive` and `authors` / `audience` as `general-personal` (DC-02) | Compliance owner | Applied as proposed; default accepted at the plan gate (DEC-F022-07) | 8 Dec 2026 |
| PA-4 | Who may read return reason records for audit? How is a comment that mentions a person corrected? | Compliance owner | **Decided**: no signed-in reader through simulated and sandbox runs. **Before G7, record the open item (DEC-F022-12)**: the compliance reviewer only, every read logged, never through Ask, export or the change feed; a correction is made by appending a row; retention under REG-006 | 8 Dec 2026 |
| PA-5 | A refused direct write to the store has no hub entry (SC-009) | Compliance owner | **Decided**: the mock writes a `refused` entry; lifting the refusal outside simulated mode needs sandbox proof that refused writes and refused action calls are recorded (E13 W-01) | 8 Dec 2026 |

## 8. Decision (compliance owner only)
- Obligations that apply (REG IDs): REG-001 (ring-fencing surfaces), **REG-002 (location)**, REG-003 (opinion;
  PA-1), REG-004 (to confirm; PA-2), **REG-006 (retention of the two new tables and the audit)**, REG-007 (approved
  positions as tamper-evident records; to confirm; F-022 provides locking and the tamper test).
- Conditions: PA-4's open item recorded before G7; the notice and find/correct/export items of section 6.
- Decision: **not yet made** (the compliance owner decides at G3 with this draft).
- Name and date: —

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D12-privacy-and-adm-assessment.md` | 2.4.0 | not computed |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/reviews/E13-ring-fencing-privacy-review.md` | plan pass 3 | not computed |
| `governance/regulatory/obligations-register.yaml` | as checked out | not computed |
