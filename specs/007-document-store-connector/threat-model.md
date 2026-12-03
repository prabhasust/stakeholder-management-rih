# Threat model (D04): Document Store Connector (F-007)

**Ready for review (G3).** A draft for the security lead (STRIDE for security, LINDDUN for privacy, plus connector and AI cases). Each threat has a control and a test with a pass and fail criterion (the criteria are in `test-strategy.md`). Elements and flows are those of `docs/architecture/architecture.md` "F-007 document store boundary".

## Elements and trust boundaries

E1 BFF documents gateway (in the BFF process) · E2 CON-05 connector (in-process) · E3 CON-12 port (F-008; in-process) · E4 SharePoint / documents mock (network: TLS ≥ 1.2, delegated or service token) · E5 documents seed and pack generator (build time) · E6 answer key (tests only) · E7 folder layout setting · E8 service identity (`Sites.Selected`; folder set-up only, tasks feedback 1/2 item 1, C1: never used for a removal).
Boundaries: B1 browser → BFF (F-004); B2 BFF/connector → SharePoint (network); B3 connector → CON-12 (in-process, then network in F-008); B4 mock-control loopback (F-002).

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| S-01 | E2 | A service identity reads documents and filters afterwards | Port refuses `kind: "service"` on every user operation; only folder set-up uses the service; every move step, including the removal of the old item, uses the user's token (C1) | T-ID-01, T-ID-03 |
| S-02 | E4 | A real token accepted by the mock, or a mock token by Graph | Mock tokens only, run-bound; real tokens 401 | T-MCK-04 |
| S-03 | E1 | A browser sends a parent's scope or sensitivity and gets a file into a wider folder | The gateway reads the parent through CON-08 as the user and ignores browser values (G2 note 3) | T-PARENT-01 |
| T-01 | E2 | A file stored in a folder whose scope or level differs from its parent | Connector check before any call (DS-03); access check first | T-STO-02, T-STO-04 |
| T-02 | E4 | A permission on a single file widens its audience | The connector never calls `invite` on a file; the mock refuses it (DS-02) | T-ACC-03, T-MCK-07 |
| T-03 | E2 | The user's removal inside a move deletes a file it should not | `deleteItem` is sent with the user's token only inside a cross-scope move, after the remove check (DS-10) and `apply_label`, for the `from` item whose own name (read as the user just before) and whose staged copy carry the same `hubDocumentId` prefix (the delete guard, a second guard); no caller delete. Pass: a `from` item with another id gets `bad_data` and no `deleteItem`; fail: any delete sent | T-MOV-07, T-MOV-11, T-ID-03 |
| T-04 | E2 | A user who may not remove files from the old folder moves a file out of it (the move would act as a delete they do not hold) | Remove check DS-10 as the user before any copy or `moveItem`: `forbidden`, `details.reason: "remove_not_permitted"`; the mock refuses a `DELETE` by a user without `write` (DS-06). Pass: refused with no copy, move or delete in the log and nothing in `_srih-move`; fail: any of those written | T-MOV-13, T-MCK-07 |
| R-01 | E2 | A move or store cannot be traced to a call | Request id to Graph (`client-request-id`), the mock log and CON-12; every read, download, store, move step and label change recorded as an audit event in the SYS-010 mock's per-run store with the request id, and read back through CON-12's audit read (D5; tasks feedback 1/2 item 2) | T-RID-01, T-MCK-09, T-AUDIT-01 |
| I-01 | E2 | A hidden file found by direct id or URL, or its existence revealed | Same 404 for hidden and missing on reads; `forbidden` for both on store, move and preview | T-ACC-02, T-STO-04, T-AUD-01 |
| I-02 | E2 | A file stays readable by its old audience after its record is raised | Move within 15 minutes; old link gives nothing after the move | T-MOV-01 to T-MOV-03 |
| I-03 | E2 | The pre-authenticated download address leaks (works without a token) | Followed once inside the connector; never returned, logged or kept | T-RID-01 (diagnostic has no `Location`), T-ACC-01 (pointer has no download address) |
| I-04 | E2 | The audience preview reveals members | Groups only; user permissions dropped | T-AUD-01 |
| I-05 | E4 | During a cross-scope move a staged copy is visible before the old item is removed | `_srih-move` hidden on every hub route; the copy inherits only the target folder's permission (ADR-004). **Residual**: a target-group member browsing SharePoint directly could see it; that is the file's final audience | T-MOV-03, T-MOV-07 |
| I-06 | E5, E6 | The answer key loaded into the mock or the hub | The mock reads seeds only | T-KEY-02 |
| I-07 | E2 | A field of an unapproved class sent to SharePoint | F-002 filter before sending | T-DCF-01 |
| D-01 | E4 | SharePoint throttles or is down; callers hang or a file is lost | Time limit, retries within budget, breaker; never "stored" unless stored; no queue | T-FLT-01 to T-FLT-03 |
| D-02 | E2 | A move half done leaves two reachable copies, or a file in no reachable place outside the held state | ADR-004 order and checks; exactly-once by name prefix. Ring-fencing first: never two; none only when held, unreachable, status `moving`, repeated with back-off inside 840,000 ms, then `IncompleteMove`. Pass: never two at any step; none only in the held state. Fail: two, or none outside the held state | T-MOV-05, T-MOV-07 to T-MOV-09, T-MOV-12 |
| D-03 | E2 | A repeat misreads a 404 on the old item: a wrong reference is taken for "removed", or a removed item for a wrong reference | The move's journal entry decides, never a 404 alone. Pass: 404 with journal and staged copy promotes; 404 with no entry is `bad_data` field `from` with nothing deleted or promoted. Fail: either swapped | T-MOV-10 |
| E-01 | E8 | `Sites.Selected` used outside simulated mode before approval | Refused in sandbox until the register says `approved` | T-SET-05 |
| E-02 | E2 | Live mode set in a simulation environment | Refused at construction | T-MODE-02 |
| E-03 | E2 | A mock shipped to a client | Separate folders; layering rule; not in the inventory | T-SEC-01 |
| E-04 | E8 | The service identity's `write` role is used to remove a file during a user's move (an identity that can see more than the user, NFR-SEC-A11) | No service delete: `moveDocument` is never given the service credential; the removal is the user's `deleteItem`; the mock refuses a service-token `DELETE` (403). Pass: no service-token `deleteItem` in the whole-suite log and the service `DELETE` refused; fail: any service removal | T-ID-04, T-ID-03 |

## Connector and AI cases

| ID | Threat | Control | Test |
|---|---|---|---|
| C-01 | Malformed reply passed on | Contract validation of every reply | T-FLT-04, T-CTR-01 |
| C-02 | Duplicate items returned twice | De-duplicated by id | T-FLT-05 |
| A-01 | Hidden instructions in a document acted on (SIM-DAT-07) | Content is bytes; neither mock nor connector parses it | T-INJ-01 |
| A-02 | A canary leaks out of scope | DS-01 on every route | T-CAN-01 |

## Privacy threats (LINDDUN) for the new data flows

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| L-01 | Seed → mock | Linkability: seed author and reviewers (`general-personal`) linked to documents | Invented people only (SYN-SAF); never sent by the connector | T-DCF-01, T-SEED-01 |
| L-02 | Connector → SharePoint | Disclosure: a restricted letter's content to a wider folder | Folder per scope and level; parent check; access check first | T-STO-02, T-ACC-01 |
| L-03 | Audience preview | Identifiability of group members | Groups only | T-AUD-01 |
| L-04 | Diagnostics | Detectability / disclosure through logs | Payload-free diagnostics; no content, token or download address | T-RID-01 |
| L-05 | Move | Non-compliance: document stays open to people who may no longer see its record | 15-minute move; F-006 cascade (OI-04, OI-06) | T-MOV-01 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `docs/architecture/architecture.md` (F-007 section) | after this plan | `097a63122605` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/007-document-store-connector/review/tasks-feedback-2.md` (items 1, 2) | Tasks feedback 2 | not hashed |
