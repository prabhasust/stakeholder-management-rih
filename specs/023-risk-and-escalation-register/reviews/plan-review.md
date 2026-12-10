# Independent review: plan gate

Blocking findings: 0

Pass: 2. Followed E02, E03 and the plan items of `prompts/author-self-check.md`. No contract parser, build or test was run (TS-01 is still the first task; P5 is open).

## Spec changes since G2 (re-approved with G3)
- SCH-01 only (FR-026 item 4 and its closing sentence, A-01, assumption row A-01): 36 existing risks becomes 18 (36 seed rows), and the seed total 77 becomes 59. The diff from the G2-approved text (`fccc837d652e`) shows nothing else. `check_gate.py --gate G2` reports STALE for this reason, as expected. `--baseline` passes.

## Earlier findings
| Finding | State |
|---|---|
| B1 link and relation rights | Fixed: all four doors use F-006 `edit` on the risk alone (contract, plan, TS-18, TS-19) |
| B2 link and relation ids not tied to the risk | Fixed: one 404 for another record's row; T-21 and refusal tests |
| B3 title search | Fixed: matched over the titles already read; TS-11 |
| B4 role filter dropped risks | Fixed: `whereIn artefact` over visible risk ids; a cut read gives `complete: false`; budgets add up; `listAll` takes the page limit the design needs |
| B5 clearing note not masked | Fixed: masked whenever `risk.description` is hidden; TS-22 sets that configuration; OI-F023-10 |
| B6 missing matrix could not be returned | Fixed: `matrix` nullable; M-20; TS-06 |
| CR-F023-01 and -02 completions | Fixed |
| TS-05 rule id (RS-08) | Fixed |
| Clear contradiction; `level` filter | Fixed |
| `escalateRisk` order of checks | Fixed |
| Data model and contract views | Fixed |
| Risk categories in F-014's list | Fixed: CR-F023-05 (still to be approved, DEC-F023-14) |
| TS-03 probe | Fixed |
| `RISK_SURFACES` | Fixed |
| Screens contract (team and sensitivity, pickers, two lists, TS reference) | Fixed |
| False history or event row | Fixed: T-22; F-032 duty (OI-F023-05) |
| G3 pack G2 check result | Fixed |
| Speed waiver | Fixed in the plan. The waiver record is still not in this checkout (see Worth fixing) |

## Blocking
- None.

## Worth fixing
- `plan.md` Constitution Check, P3 row: it says changes to others' artifacts are by "CR-F023-01 to CR-F023-04". Fix: CR-F023-05.
- `plan.md` Constitution Check, P17 row: it says five text sequences; `docs/architecture/architecture.md` §15.4 now has six. Fix: say six.
- `plan.md` "Integration decisions", risk writes row: links and relations point to §15.4 S4, which is clear and close. Fix: name S6.
- WVR-PERF-01 (`plan.md` "Complexity Tracking", DEC-F023-13): I found no record of it in `governance/decisions/` here, and a text search of `main`'s `DECISIONS.md` for it found nothing. I relied on plan feedback 1. Fix: the owner confirms where it is recorded before G5.

## For the approver: defaults confirmed by approving
| ID | Default |
|---|---|
| Q1 to Q5, FR-011, FR-020 | Already accepted at the spec gate |
| DEC-F023-03 | A user holding only Relationship Owner cannot own a risk |
| DEC-F023-04 | Soft delete and archive are one action; no restore; an archived risk takes no change |
| DEC-F023-06 | Message wording M-01 to M-26 |
| DEC-F023-09, -10 | Required fields; the 16 named risks |
| DEC-F023-11, -12 | No reopen; order by escalated, rating, title; cap of 1,000 |
| DEC-F023-14 | CR-F023-05 |

Decided under DLG-001 and still to be re-checked: DEC-F023-01 (architect, G5), DEC-F023-02 (security lead, G5), the D14 interim default (OI-F023-03, compliance owner). OI-F023-06 (E09): the provision is in the plan (R-14, TS-33); the text does not exist yet.

## Checked and found sound
- The G3 pack hashes match the files as they stand, including `plan.md` after its last edit.
- Every FR, NFR and SC has a row in the requirement-to-design map.
- The contract has 19 operations (6 read, 13 write), matching the plan.
- The mock's scope change moves child rows without going through the update check, so RS-21 will not block it.
- The pickers the screens contract names fit: `OwnerPicker` returns a hub user id, and the stakeholder card carries `personType`.
- Reads and writes are as the signed-in user; there is no new service identity, direct call, package or region.
- The threat model covers the new link, clearing-note and false-row threats, each with a test or a named residual risk.
- Sequence S6 matches the access rule for links and relations.
