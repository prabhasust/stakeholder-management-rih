# Ring-fencing and residency assessment — F-006 Access model (D14)

**Ready for review (G3).** Drafted by the agent; the compliance owner decides. Candidate obligations `REG-001` (ring-fencing) and `REG-002` (Australia only); this assessment does not decide whether or how they apply.

## 1. Every place a record can be seen, sent or stored after this feature

| Surface | Exists at end of F-006? | Rule applied | Test | Ring-fencing pack entry |
|---|---|---|---|---|
| Read by id | Yes (in-process; HTTP routes F-013) | AM-02, AM-04, AM-05 | T-VIS-01, T-VIS-02 | Yes |
| List | Yes | AM-04, AM-05; counts over visible rows | T-VIS-01, T-CNT-01 | Yes |
| Search | Yes | AM-04, AM-05; hidden fields not searched | T-VIS-01, T-MASK-03 | Yes |
| Direct identifier and link from another record | Yes | AM-04, same reply as missing | T-VIS-02 | Yes |
| Change feed (changes since a point) | Yes | AM-04; records that left a user's scope no longer returned | T-VIS-01 | Yes |
| Export (rows; file formats by F-013, F-027, F-033) | Yes | AM-02 export right, AM-04, AM-05; logged with count | T-ACT-02, T-MASK-01 | Yes |
| Allowed-areas answer | Yes | Derived from rights; holds no record | T-AREA-01 | Yes |
| Access log and "who saw what" | Yes | Reviewer only; holds no field value | T-LOG-08, T-RCP-01 | Yes |
| Access report export (paged) | Yes | Reviewer only; every page logged; nothing dropped | T-EXP-01 to T-EXP-03 | Yes |
| Settings and impact preview | Yes | Administrator only (the mapping rows reach no one else); totals only, user totals null in production | T-SET-04, T-SET-06, T-IMP-01, T-IMP-02 | Yes |
| A Document of a record whose scope changed | Yes (metadata) | Held `IncompleteMove`; visible to users who see both scopes (F-007 moves the file) | T-SCH-06 | Yes |
| Background job actions (F-012) | Yes | AM-02 on configuration | T-BG-01 | Yes |
| Elevation, access report, end early (F-008) | No (F-008) | Role rules FR-036 | T-RFP-02 | Yes (rule only) |
| Documents (F-007), AI (F-019), reports (F-027), notifications (F-032), feed (F-035) | No | Each must call `packages/access-model` and add its entry | — | Added by each feature (FR-011) |

## 2. Scope and sensitivity rules

As data-model §6: clearance is per scope; `network-and-retail-facing` needs both scopes and the level in both; **`hub-wide` needs any role and the clearance for its level** (a `sensitive` or `restricted` hub-wide record is refused to a role holder without it, as F-005 RS-09; plan feedback 1, item 1; canaries T-CAN-02). Scope change only through the one store action (ADR-003); every child and link moves with its parent in one transaction; a linked Document is held as `moving` and visible only where both scopes see it until F-007 moves it (ADR-006).

## 3. Residency

| Component | Location | In Australia? |
|---|---|---|
| BFF, background service, `packages/access-model` | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Settings, access log, records (SYS-006) | Australia geography | Yes |
| Mocks, seeds, answer key | Loopback; repository | Yes (synthetic only) |
| Security events | F-008's port; destination inside the client environment (F-008) | Decided by F-008 |
| Build-time content writer | Outside Australia (WVR-002) | No; synthetic content only, no hub data |

No new region, service or model. `check_residency.py`: **not run** in this session.

## 4. Findings

| # | Finding | Owner | Gate |
|---|---|---|---|
| RF-01 | Real enforcement evidence needs the Dataverse solution (security roles, owning teams, column profiles, bound action, log table); until then simulated only | Product owner (DEC-F005-02, DEC-F006-17) | Next replanning |
| RF-02 | Placeholder rules (A-02 scopes, Q3 column-profile holders, hidden fields): client compliance supplies the real ones (FS O3) | Compliance owner | Before G7 |
| RF-03 | The platform match check (FR-037) is "not run" until a person runs it in sandbox | Security lead | First sandbox run |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `967b17b44fea` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
