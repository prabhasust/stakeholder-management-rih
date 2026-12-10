# Open items — F-024 Documents and correspondence (plan stage)

Every item that is not closed at G3, with its options, the recommendation (a **Proposal**), the person who decides and
the gate by which it must be decided. Nothing here is marked passed.

| ID | Item | Options | Recommendation (Proposal) | Owner | Gate |
|---|---|---|---|---|---|
| DEC-F024-01 | CR-F024-01: F-005 Document columns, `srih_documentlink`, `srih_documenthistory`, `documentTopics`, RS-24 to RS-26 | A approve; B reject (FR-002, FR-003, FR-009, FR-021 cannot be met) | A | architect (F-005 owner; WVR-001) | G3 |
| DEC-F024-02 | CR-F024-02: cascade by parent (A), classes for the new tables (B), `DOCUMENT_SURFACES` and probe ids (C) | A approve all; B approve B and C only (person links would move documents wrongly, T-20) | A | product owner as F-006 owner; security lead | G3 |
| DEC-F024-03 | CR-F024-03: retention label in the store step, `relabelDocument`, type codes from settings; port 1.0.0 → 1.1.0 | A approve; B label call from F-024 (forbidden by F-007 D1) | A | architect (F-007 owner) | G3 |
| DEC-F024-04 | CR-F024-04: Documents tab on five pages; quick link `onDocuments` | A approve; B a `/documents/for/{id}` page (collides with the page address) | A | product owner | G3 |
| DEC-F024-05 | Soft delete and archive one store action with `removal` kind; no restore door; removed document takes no change | A as proposed; B add a restore door (scope growth) | A | product owner | G3 |
| DEC-F024-06 | Message wording M-01 to M-27 | A accept; B change named messages | A | product owner | G3 |
| DEC-F024-07 | **Decided 10 Dec 2026 (A-06 part)**: no malware scanning in the hub; SharePoint's built-in detection, sandboxed serving, risky types refused; a person confirms scanning in sandbox (OI-F024-09). Still open for G3: A-07 Open and Download are reads, not exports | A accept both; B require scanning (new service, ADR and cost) | A | security lead | G3 |
| DEC-F024-08 | **Accepted at G3 feedback 1** with the editAddress checks (https, tenant SharePoint host, else null; `rel="noopener noreferrer"`; T-35): "Edit in Microsoft 365" is a navigation, not a direct call (ADR-F024-07) | A accept; B drop the action (FR-016 not met) | A | security lead | G3 |
| DEC-F024-09 | CR-F024-05: F-018 attachments carry parent and both labels | A approve; B leave attachments without parent (FR-002 gap) | A | product owner (F-018 owner) | G3 |
| DEC-F024-10 | CR-F024-06: incoming links (F-016 View source, F-014 rows, F-018 card) land on the page; F-019 unchanged | A approve; B keep SharePoint addresses (no hub access check, FR-017 gap) | A | product owner | G3 |
| DEC-F024-12 | Pack version: next free minor at rebase (base `2.16.0`) | A as proposed | A | synthetic-data owner (product owner role) | G3 |
| DEC-F024-13 | Detail proposals: cap 500 with `complete`; order; filters; ≤ 20 topics; title from file name; synthetic allowed list | A accept; B change named items | A | product owner | G3 |
| DEC-F024-14 | Spec changes SCH-01 to SCH-03 (`spec-changes.md`) | A accept (re-approves the spec with G3); B revert and leave the G2 notes open | A | product owner | G3 |
| OI-F024-01 | D14 confirmation that the surfaces meet FS-ACC-03, FS-ACC-04 | A confirm on `ring-fencing-residency.md`; B ask for changes | A, after sandbox evidence | compliance owner; security lead | before G7 |
| OI-F024-02 | DC-02 classes of new columns and tables; not profiling (REG-003, REG-004); retention mapping owner | A confirm `privacy-assessment.md`; B reclassify | A | compliance owner | before G5 |
| OI-F024-03 | Sandbox: both labels on a stored file; relabel; folder permissions | A a person runs TS-34 in the UST tenant | A | architect; a person runs sandbox | before first sandbox run |
| OI-F024-04 | Sandbox: new columns and tables, cascade by parent, store roles for links | A a person runs the sandbox checks | A | architect; security lead; a person | before first sandbox run |
| OI-F024-05 | E09 check of agent-written pack text (WVR-002) | A provision checked at G3, text at G5 | A | reviewer | G3 (provision), G5 (text) |
| OI-F024-06 | File stored whose record was never saved | A F-033 reports it; B a clean-up job here (no queue by Q6) | A | product owner (F-033) | F-033 G3 |
| OI-F024-07 | Address made before a cross-scope move answers 404 | A F-049 decides; B redirect table here (scope growth) | A | product owner (F-049, F-016) | F-049 G3 |
| OI-F024-08 | IT-122: baseline still says "queued" | A product owner raises the baseline change request | A | product owner | before G7 |
| OI-F024-09 | Proposed glossary terms (document, correspondence, parent, linked record, tag, document type, sensitivity label, retention label, label state) | A add in the G7 batch | A | glossary owner | G7 |
| OI-F024-10 | P-01: client supplies type list, allowed file types, retention mapping | A collect before F-036 | A | product owner | before F-036 |
| OI-F024-11 | A-09: add F-007 to F-024's `depends_on` in `features.yml` | A add at replanning | A | product owner | replanning |

Decided, listed for completeness: DEC-F024-11 (WVR-PERF-01, standing rule); Q6 no queue (product owner, G2).

## Checklist status

`requirements.md`: every item ticked. Spec changes at this stage: `spec-changes.md` (SCH-01 to SCH-03).
