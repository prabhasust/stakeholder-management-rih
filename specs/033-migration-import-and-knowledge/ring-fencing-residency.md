# Ring-fencing and residency assessment (D14) — F-033

**Ready for review.** Drafted for the compliance owner.

## 1. Every place a record can be seen, sent or stored

| Place | Scope and sensitivity rule | Test |
|---|---|---|
| Migration review list and batch page (UI-01, UI-03) | batches of a scope the steward holds; rows hidden otherwise (404) | TS-03, TS-04 |
| Match results and conflict report | over readable records only; no hidden id, name or count | TS-08, TS-09 |
| Reconciliation report | counts per batch only, batch in scope | TS-12 |
| Records loaded | carry the batch's scope and the row's sensitivity | TS-11, TS-31 |
| OneNote listing and capture items | owner's own pages only; capture item takes the importer's scope and chosen sensitivity | TS-15 |
| Confirmed page document | F-007 folder for the record's scope and sensitivity | TS-16 |
| Sessions, documents, proposals | session scope; participants only decide | TS-17, TS-18 |
| Excel export and refresh | the list's scoped query; `general` and `general-personal` columns; no `sensitive`/`restricted`/`retail-facing` row | TS-21, TS-23 |
| Logs and diagnostics | no content; ids and counts only | TS-27 |
| Mocks and seeds | synthetic; local only | TS-28, TS-34 |

## 2. Same rule everywhere

Screens, documents, exports and (later) AI use the same F-006 `decideAction` and scoped queries; the probe and canary
sweep cover every new read door and every exported workbook (GTE-RF-01).

## 3. Residency

| Component | Location | Status |
|---|---|---|
| BFF, records store, document store | Australia (existing) | confirmed in earlier features |
| CON-06, CON-07 | `*_PROCESSING_LOCATION=Australia` or no build | enforced (TS-35) |
| SYS-005 OneNote, SYS-022 Excel/OneDrive | client tenant | **placeholder in the catalogue** (OI-03; compliance owner); simulated only until confirmed |
| Mocks | developer machine | local only, synthetic |

## 4. Exports leave hub control

Once written, a workbook is in the user's OneDrive (same tenant, residency as OI-03). The hub cannot recall it
(RR-02). Controls: two classes only, logged, alert above 500 rows.

## 5. Decision for the compliance owner

Accept Q5 interim A and the OI-03 interim (simulated only), or change them at G3.

## Sources used

As `plan.md` "Sources used".
