# Connector impact (D11) — F-024

**Ready for review.** F-024 adds no backend and no connector. It changes two connectors and their mocks by change
request and uses a third unchanged. Every user operation acts as the signed-in user; no service identity is used.
Live mode stays refused (decision 2).

| Connector | Target | What F-024 uses | Change | Mock | Sandbox (a person) |
|---|---|---|---|---|---|
| CON-05 document store | SYS-004 SharePoint Online | `storeDocument` (with `retentionLabelName`), `downloadDocument`, `relabelDocument` (new) | **CR-F024-03**: retention label in the store step; `relabelDocument`; any type code; port 1.0.0 → 1.1.0; connector specification §store and the port contract updated by the CR's task | documents mock unchanged in behaviour; "leaves out" text corrected (holds only) | OI-F024-03: both labels on a stored file in the UST tenant; relabel; folder permissions |
| CON-12 audit and labels | SYS-010 Purview labels | only inside CON-05's store and relabel steps (F-007 D1); F-024 makes no call of its own | none (F-008 `LabelChange` already has both labels; its rules gate them) | labels mock unchanged; it records label assign and the audit events F-007 sends | covered by OI-F024-03 |
| CON-08 record store | SYS-006 Dataverse | `readRecord`, `listRecords`/`listAll` with `whereIn`, `listRelated` (`documentTopics`), `applyChangeSet`, `archiveRecord` | **CR-F024-01**: seven Document columns, `srih_documentlink`, `srih_documenthistory`, `documentTopics`, RS-24 to RS-26; **CR-F024-02 A**: cascade selection by parent (mock RS-14) | records mock changed with the connector | OI-F024-04: columns, tables, cascade by parent and store roles in the sandbox |

**Contract tests and faults**: TS-27 (five fault modes per added operation in simulated mode; the same suite listed for
sandbox). **Data classes sent**: CON-05 sends `general`, `sensitive` and `restricted` file content to SYS-004 (allowed by
the catalogue); CON-12 sends a document id and label ids (`general`; the catalogue on this branch lists
`["general", "security"]` for SYS-010, **Observed**, so the data-class filter passes, F-008 FR-019); CON-08 sends
`general` and `general-personal` fields.

## As built (T102, 10 Dec 2026)

As planned, with two notes. The records mock rules were RS-24 to RS-26 on this branch; on the base F-025 had taken
RS-24, so at the base merge the three moved to the next free ids, RS-25 to RS-27 (coordinator). No held-move read was added to CON-08
(owner decision of 10 Dec; FR-020 interim), so the documents tab and page rely on RS-16. CON-05 port 1.1.0, the
retention label in the store step and `relabelDocument` are built as planned; F-018 capture now waits 1 s and stores once
more when a label call is throttled (coordinator decision of 10 Dec, T048), with the label connector limit unchanged.

## Sources used

As `plan.md` "Sources used".
