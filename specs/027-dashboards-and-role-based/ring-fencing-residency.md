# Ring-fencing and residency assessment (D14) — F-027

**Ready for review (G3).** Drafted by the agent; the compliance owner and the security lead decide. Spec governance flag
"adds a surface where a record can be seen": Yes. Candidate obligations `REG-001` (ring-fencing), `REG-002` (Australia
only), `REG-003` (privacy by design), `REG-004` (automated decision-making transparency); whether and how each applies is
the compliance owner's (`domain-overlay-applicability.md`).

## Surfaces added (list `REPORT_SURFACES` in `tests/security/ring-fencing-surfaces.ts`, `builtBy: "F-027"`)

| Surface | Door / place | Rule applied | Residency | Test |
|---|---|---|---|---|
| S1 View | `getDashboardView` (areas, escalated list, headline totals) | SYS-008 row rules as the viewer + hub second check on the record's current scope, level and state re-read as the viewer (`canSee`, not restricted, `general`/`sensitive`, active, confirmed and not removed); counts over kept rows only; names from CON-08 as the viewer | BFF in memory; SYS-008 region not recorded (OI-02, sandbox refused) | T-RF-01, T-RF-02, T-AREA-01, T-CAN-01, T-RFP-01 |
| S2 Drill-through | `listFigureRows` | as S1, re-read per request; a hidden organisation id gives an empty page; links decided again by the target page | as S1 | T-DRILL-01, T-RF-01, T-CAN-01 |
| S3 Filter choices | `DashboardView.filterChoices` | only ids on counted rows before role, topic and organisation filters; names from reads as the viewer | as S1 | T-FILT-03 |
| S4 Export file | `exportDashboardView` | export right from `ROLE_RIGHTS`; same content model as S1; marked; logged with ids; streamed to the caller only | file built in the BFF; leaves the hub only to the user | T-EXP-01 to T-EXP-05, T-LOG-02 |
| S5 Board pack | `produceBoardPack` | as S4, Board view and export right (executive, S&E Lead) | as S4 | T-PACK-01 |
| S6 Personal view | `srih_personalview` and its five routes; the chart in the browser | owner-only (RS-21) + F-006 grant `personal-view`; saved record values re-opened as the owner; list rows from the list's own door | Dataverse per F-005 | T-PV-01 to T-PV-04 |

The reports door is added to F-043's door registry (`reports`, CR-F027-07) and run by the Retail-side probe; F-006's
ring-fencing pack lists S1 to S6 (FR-016).

## Ring-fencing rules checked

- A Network-only viewer sees only Network (and hub-wide) numbers; a Retail-facing viewer only Retail-facing (FS-RPT-04).
  Answer-key cases for `V1`, `V2`, `V3` against `V4`, `V5`, `V6`.
- The composite scope needs both team scopes at the row's level (`canSee`, RPT-04).
- Restricted never received, counted or shown; the same sentence for every viewer (FR-049); `leftOut` in the log only.
- A mover sees nothing from the old scope on the next request (no copy kept, FR-015; T-NOC-01).
- Hidden = unknown everywhere (figure id, filter value, saved value, personal-view id).

## Residency (processing locations as `plan.md`)

| Component | Location | In Australia? |
|---|---|---|
| Web screen, BFF reports module, CON-10, Office writer | loopback now; UST Azure Australian region when hosted (F-011) | Yes |
| CON-10 and SYS-008 data classes | Q1 option A sends rows of sensitive records: recorded **general, sensitive**; the class of a row's subject and title follows its `dataClass`; any other class is `bad_data` | For the product owner as security lead at G5 (G3 pack OI-F027-08) |
| SYS-008 (sandbox) | catalogue placeholder `<confirm capacity region; must be Australia>` | Unknown: CON-10 refuses sandbox and live until recorded `Australia` (OI-02, FR-034) |
| Reports mock | 127.0.0.1:3449 | Yes (synthetic only) |
| CON-08 reads, personal views | Dataverse per F-005 | Yes |
| Logs | F-006, F-008, SYS-011 | as those features |

## Open, not decided

| Item | Interim | Owner |
|---|---|---|
| DEC-F027-19 | A row in a scope the settings mark ring-fenced, at General or Sensitive, is carried as `general`; DC's "restricted = ring-fenced" reading would remove ring-fenced numbers, which FS-RPT-04 asks for | Compliance owner (OI-F027-03) |
| OI-F027-03 | This assessment's confirmation | Compliance owner; security lead, before G7 |
| OI-F027-04 | REG-004 applicability | Compliance owner, before G7 |
| OI-02 | SYS-008 capacity region | Architect, before sandbox |

Evidence from the mock is early warning only; IT-18 and IT-32 in the sandbox, run by a person, are the proof (P18).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/027-dashboards-and-role-based/spec.md` | G2-approved | `6d58e4875387` |
| `specs/027-dashboards-and-role-based/plan.md` | this stage | `d8504a96f8a3` |
| `specs/027-dashboards-and-role-based/data-model.md` | this stage | `1c96fae324a5` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/regulatory/domain-overlay-applicability.md` | Unversioned | `fd8752be20b0` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
