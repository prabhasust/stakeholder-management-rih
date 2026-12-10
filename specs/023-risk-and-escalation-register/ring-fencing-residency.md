# Ring-fencing and residency assessment (D14) — F-023

**Ready for review.** Drafted by the agent; the compliance owner and the security lead decide. Spec governance flag
"adds a surface where a record can be seen": Yes.

## Surfaces added (list `RISK_SURFACES` in `tests/security/ring-fencing-surfaces.ts`, `builtBy: "F-023"`, CR-F023-02 part C)

| Surface id | Door / place | Rule applied | Test |
|---|---|---|---|
| `risk-list` | `listRisks` (table, filters, `total`) | F-006 read as the user; counts over returned rows | TS-03, TS-04, TS-11 |
| `risk-search` | `listRisks?q=` | titles of risks already read as the user; keyword never logged | TS-04, TS-11 |
| `risk-matrix` | `getRiskMatrix` (register matrix and Home card) | counts over risks the user may open; zero-visible user gets zeros and the empty state | TS-04, TS-21 |
| `risk-page` | `getRisk` (header, people, related, history, counts) | 404 one body; each list filtered; restricted read logged | TS-04, TS-22 |
| `risk-escalated-list` | `listEscalatedRisks` | as `risk-list` | TS-04, TS-15 |
| `risk-role-filter` | `listRisks?role=` | links read as the user, only for risks already visible; a cut read says so | TS-20 |
| `risk-link-requests` | `addRiskPersonLink`, `addRiskRelation` | `edit` on the risk; hidden = unknown, one body | TS-18, TS-19 |
| `risk-link-ends` | `endRiskPersonLink`, `endRiskRelation` | `edit` on the risk; the link or relation must be on that risk, else the one 404 | TS-18, TS-19 |
| `risk-clearing-note` | history `note` on `getRisk` and write replies | masked whenever `risk.description` is hidden; real store column security to mirror it (OI-F023-10) | TS-22 |
| `risk-escalation-event` | `srih_escalationevent` rows | recipients only users who may open the risk; returned by no door; F-032 re-decides at delivery | TS-13, TS-38 |
| `risk-settings` | `getRiskSettings`, `getEscalationContacts` | configuration; contacts to the hub administrator only | TS-06 |
| `person-and-organisation-risks` | F-014 pages' risks list (CR-F023-03) | unchanged F-014 rule; no rating | TS-24 |

No new surface bypasses F-006. No store aggregate or service identity is used for a user-facing count (P6, P7).

## Fail closed

- A missing or unreadable sensitivity: F-006 treats it as most restrictive (P7) — unchanged.
- A missing matrix setting: `matrix: null`, every cell "No band set", the screens say it is not set up; no band guessed.
- A missing contacts setting: empty list, `noContactsSet: true`; nobody named.
- A missing table class for a new table: F-006 grants nothing (CR-F023-02 part B adds them).

## Residency

| Component | Where | In Australia? |
|---|---|---|
| Risk screens | browser, loopback; hosted F-011 | Yes (local) |
| Risk doors | backend, loopback; hosted F-011 | Yes (local) |
| CON-08, records mock, new tables | loopback; Dataverse per catalogue (SYS-006) | Yes |
| Pack, answer key, CI | F-001 pipeline | As approved |

No new region, service or model.

## For the compliance owner and security lead

Confirm that the surfaces above, and the event table as the hand-off to F-032, meet FS-ACC-03 and FS-ACC-04
(OI-F023-03).

**Interim (plan feedback 1, DLG-001)**: the same interim default as F-051's for D14, flagged for the compliance owner.
Its record is not in this checkout (it arrives with the base merge), so its terms are not restated here. The compliance
owner's confirmation is **not** recorded as given.
