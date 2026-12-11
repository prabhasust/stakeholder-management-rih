# Sandbox hand-off: F-024 Documents and correspondence

**Needs input.** F-024 is built and tested in simulated mode only. The agent signed in to no tenant and set no connector
to `sandbox` or `live`. A mock applies a copy of the access rules: it is early warning, never proof. This note is for
the person who runs sandbox mode (the UST test tenant). Owners and gates are **Proposal**; a person confirms them at G5.

Before the first run: set CON08_MODE and CON05_MODE to `sandbox` in the sandbox profile, point the labels connector
(CON-12) at the tenant as F-008's hand-off says, and set the backend's `sharePointTenantHost` to the UST tenant's
SharePoint host (T084). Use the same synthetic pack (2.19.0 since the base merge) and its seeded users. Never copy a record, title or file
into the evidence.

| # | Item | Run | Expected result | Owner (Proposal) |
|---|---|---|---|---|
| 1 | CON-08 contract (records part of TS-27; CR-F024-01) | `npm test -- tests/contract/record-store-f024.contract.test.ts` with the sandbox profile | Every test passes as in simulated mode: the seven new Document columns, the link and history tables and the topic association exist; a document's parent never changes (RS-25); a link to another access level is refused (RS-26); history rows cannot be changed (RS-27); a change set is all or nothing. Each difference from the simulated run is a finding for the mock | Test lead |
| 2 | CON-05 and CON-12 contract (documents part of TS-27; CR-F024-03) | `npm test -- tests/contract/document-store-f024.contract.test.ts` with the sandbox profile | Every test passes as in simulated mode: a stored file carries both the sensitivity label and the retention label; `relabelDocument` applies both as the signed-in user; a failed label leaves the file stored with `stored_label_not_applied`; live mode is refused | Test lead |
| 3 | TS-34 co-authoring (FR-016, SC-007) | Two seeded users who may update one linked Word file each press "Edit in Microsoft 365" on its document page at the same time | Both open the same file in Word for the web and both can edit it; the hub makes no copy and sets no lock. Record the date, the two personas and what was seen | Test lead |
| 4 | TS-35 and OI-F024-09 (DEC-F024-07, A-06) | In the tenant's SharePoint admin settings, look at malware detection for the document libraries the hub uses | Microsoft 365's built-in malware detection is on. Record what was seen; the hub builds and calls no scanner | Security lead |
| 5 | OI-F024-03: labels | Upload a file through the hub as the S&E Lead to a General, a Sensitive and a Restricted record; then press "Try the label again" on a document stored with the labels service off | Each file in SharePoint shows the sensitivity label of its record's level and the retention label of its record's kind; the retry applies both and the page shows them | Architect; a person runs it |
| 6 | OI-F024-03: folder permissions per scope and level | Sign in to SharePoint directly as a Network user and as a Retail-facing user | Each sees only the folders of the scopes and levels their groups hold; no Retail-facing file is listed to the Network user | Security lead |
| 7 | OI-F024-04: new columns and tables, store roles for links | As each seeded persona, read and write document links and history through the hub doors, then try the same directly against the store with that user's token | The store's security roles give the same answers as the hub (links and history readable only with the document; history never changed); a direct write the hub would refuse is refused | Architect; security lead |
| 8 | OI-F024-04: cascade by parent | Change a record's sensitivity through the store's bound scope-change action (as F-049 will call it) | Every document stored with the record moves with it to the new folder and label; a linked person's or further record's change moves none | Architect |

Record each result with the date and the person in this file or the G6 pack. A difference from simulated mode is a
finding for the mock, not for the tenant.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/024-documents-and-correspondence/tasks.md` (T099) | G4-approved, boxes ticked since | `502d8f5cb463` |
| `specs/024-documents-and-correspondence/test-strategy.md` (TS-27, TS-34, TS-35) | G3-approved | `b9583c54d460` |
| `specs/024-documents-and-correspondence/plan.md` (open items OI-F024-03, -04, -09; DEC-F024-07) | G3-approved | `44ad5d81f469` |
