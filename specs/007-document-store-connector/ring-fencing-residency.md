# Ring-fencing and residency assessment (D14): Document Store Connector (F-007)

**Ready for review.** Drafted for the compliance owner, who decides (spec governance flag: "Adds a surface where a record can be seen: Yes").

## 1. Surfaces added

| Surface | Who can reach it | Rule applied | Where enforced | Test |
|---|---|---|---|---|
| List folders / list documents | Signed-in user through the BFF gateway | Scope membership and clearance (DS-01) | SharePoint folder permissions; mock copy in simulation | T-ACC-01 |
| Read details / download | as above | as above; hidden = missing | as above | T-ACC-01, T-ACC-02 |
| Direct link (URL or `{driveId, itemId}`) | as above | as above | as above | T-ACC-02, T-MOV-02 |
| Audience preview | as above | Folder must be openable; groups only | as above plus connector | T-AUD-01 |
| Store / move | as above | Access check first; parent = folder; both folders for a move; for a move, the user's remove right in the old folder checked before any copy (DS-10) and the old item removed as the user, never as the service (tasks feedback 1/2 item 1) | Connector plus SharePoint | T-STO-04, T-MOV-06, T-MOV-13, T-ID-04 |
| Staged copies (`_srih-move`), including the held item after the old item is removed (status "moving") | Nobody through the hub | Hidden on every route; never reachable in two places | Connector (ADR-004) | T-MOV-05, T-MOV-07, T-MOV-12 |
| Documents mock status view | Test users | F-002 rules; no content | Mock | T-MCK-06 |

No screen, report, export, search, notification, feed or AI source is added. The libraries are an AI source later (NFR-AI-04), governed by F-019 and F-028.

## 2. Same rule on every surface (P7, DC-05)

The four document doors join the ring-fence probe's door registry (`mocks/ring-fence-probe/door-registry.ts`, F-043), so the ring-fencing test pack runs them for a user in each placeholder scope (FR-019, T-RFP-01). The rule is the one F-005 uses for records (scope membership, clearance at or above the level), taken from the same `data/synthetic/seeded-users.ts`, so documents and records cannot drift apart in simulation.

## 3. Residency

| Component | Processing location | In Australia? |
|---|---|---|
| CON-05 connector, BFF documents gateway | BFF process: workstation or CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-004 SharePoint Online | Catalogue: Australia (NFR-ARC-02) | Yes |
| Documents mock | Loopback on workstation or CI | Yes (synthetic only) |
| Pack generator, seeds | Repository / workstation | Yes (synthetic only) |
| Build-time content writer (coding agent) | Outside Australia, under WVR-002; synthetic content only, no hub data | No; waiver |

## 4. Findings

| ID | Finding | State |
|---|---|---|
| RF-01 | Access evidence is simulated early warning only; real folder permissions are proved in sandbox (NFR-INT-11, CF-21) | Open by design; sandbox run by a person |
| RF-02 | Placeholder scopes (A-02) until FS O3 is decided | Open; compliance owner before G7 |
| RF-03 | Staged copy visible to the target group outside the hub during a cross-scope move (ADR-004, I-05) | For the compliance owner to accept or change |
| RF-04 | A cascade with no person present (OI-06) is F-006's | Open; F-006 |

## 5. Compliance owner's decision

Not recorded. The compliance owner decides at G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
