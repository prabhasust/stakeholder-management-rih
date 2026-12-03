# Sandbox hand-off: CON-05 document store (F-007)

**Needs input.** CON-05 (`connectors/document-store/`) and the documents mock (`mocks/document-store/`) are built and tested in simulated mode only. This note is for the people who run sandbox mode and approve what it needs. The agent ran nothing here: it signed in to no tenant and set no connector to `sandbox` or `live`.

The owner and gate of each item are **Proposal** (the agent's suggestion); a person confirms them at G5.

## 1. Parity (T079; FR-014, T-PAR-01)

The contract tests of T-CTR-01 are the tests a person runs in sandbox mode against the UST simulation tenant, with the same synthetic pack (`realInterfaceForm`):

- `tests/contract/documents-contract-files.test.ts` (T-CTR-01, file part): the contract files parse, name every operation the port needs, and refuse what they should;
- `tests/integration/documents-mock-operations.test.ts` (T-CTR-01, reply part): every reply validates against `contracts/document-store-graph.openapi.yaml`, refusing undeclared properties. In sandbox mode the same validation is applied to Graph's replies;
- the connector suites `tests/integration/document-store-*.test.ts`, pointed at Graph (`documentStoreAddress`, mode `sandbox`), compared with their simulated results (T-PAR-01: same results; a difference is fixed in the mock).

The person records every difference in `implementation-notes.md` or the G6 pack. A difference is a finding for the mock, not for the tenant.

What stays unproven in simulated mode (CF-21, NFR-INT-11; connector specification §10):

- that SharePoint's folder permissions give each group only its own folder (the mock copies the rule, DS-01; early warning only);
- that a label applied through CON-12 really protects a file on SharePoint;
- real Graph throttling and copy latency (the 15-minute measure on real SharePoint is F-036's);
- tenant residency.

| Evidence a person produces | Owner | Gate |
|---|---|---|
| Sandbox run of the tests above, with the differences recorded | Test lead | G6 |

## 2. Items for a person (T088)

| # | Item | Owner | Gate |
|---|---|---|---|
| 1 | **Spectral lint of the three contract files** (`contracts/document-store-graph.openapi.yaml`, `contracts/document-folder-layout.schema.json`, `contracts/documents-seed.schema.json`). Plan P5; **not run**: Spectral is not installed and `.spectral.yaml` is human-owned (**Decision**, tasks feedback item 3: deadline G5) | Tech lead | **G5** |
| 2 | The **[Confirm] vendor facts** (DEC-F007-11, research R-02), checked against Microsoft's documentation before the first sandbox run: the copy monitor, the 302 download, `invite` to a group on a folder, a member's read of a folder's permissions, the simple-upload limit, QuickXorHash, and **how real SharePoint shows a user's right to remove from a folder** (the DS-10 remove check reads the folder's permissions as the user against the token's `groups` claim) | Tech lead | Before the first sandbox run (G6) |
| 3 | **OI-F007-RB**: what the recycle bin does after a user's `DELETE` of the old item in a move across scopes | Tech lead, with the records owner | Before the first sandbox run (G6) |
| 4 | Permission register entry **DEC-F007-03**: widen the delegated `Files.ReadWrite.All` entry's `used_by` to CON-05 file operations, including the user's removal of the old item in a move across scopes (OI-01) | Security lead | Before sandbox mode (G6) |
| 5 | Permission register entry **DEC-F007-04**: the application `Sites.Selected` entry, `write` on the hub's one site, for folder set-up only (ADR-003) | Security lead | Before sandbox mode (G6) |
| 6 | **OI-02**: folder set-up stays refused outside simulated mode until item 5 is approved; then set `sitesSelectedApproved` to `true` for that environment | Security lead | Before folder set-up outside simulated mode |
| 7 | **The real Microsoft 365 audit feed for documents** (FS-ACC-08, D5): read SharePoint's `FileAccessed`, `FileDownloaded` and `FileModified` events through CON-12 (F-008) and check they carry the hub's `client-request-id`. In simulated mode the documents mock's recorder (T094) stands in for this feed (implementation notes §4a T075) | Security lead | G6 |
| 8 | **Encryption at rest for SYS-004** (NFR-001; `nfr-verification-plan.md`): the platform's, recorded from the tenant's settings | Security lead | G7 |
| 9 | **I-05** (threat model, ADR-004 residual risk): a target-group member browsing SharePoint directly could see a staged copy in `_srih-move` before the old item is removed. Accept or add a control | Security lead | G5 |

## 3. What the agent must not do

- Sign in to any tenant, the UST simulation tenant included.
- Set a connector to `sandbox` or `live` and run it.
- Request a Graph scope that the permission register does not approve.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/007-document-store-connector/connector-specification.md` | G4 | `ef1859e3d4dd` |
| `specs/007-document-store-connector/tasks.md` (T079, T088) | G4, boxes ticked | `aa8d97dad45f` |
| `specs/007-document-store-connector/threat-model.md` | G4 | `df4efe3cd757` |
