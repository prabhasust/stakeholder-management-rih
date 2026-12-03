# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed the revised `plan.md`, `data-model.md`, `research.md`, `test-strategy.md`, `threat-model.md`, `checklists/spec-changes.md`, the contracts and `governance/packs/006-access-model/G3-pack.md` against `review/plan-feedback-1.md`, E02 and E03.

**First item: spec changes.** `check_gate.py --gate G2 --feature 006-access-model` reports G2 STALE (**Observed**). This is expected. `spec.md` now hashes to `96fd3dc3aafd` (**Observed**, matches the G3 pack); G2 approved `1edfa82b8ac9`. `checklists/spec-changes.md` lists three added sentences, each marked Decision with its source:
1. FR-012: refuse a change that leaves no group mapped to `hub_administrator`.
2. FR-031: refuse a hidden-field or ring-fenced change that widens the administrator's own access. The only exception is a repair (restore the last valid version, or map the repair group to the administrator role), which is logged `access.repair` with a security event.
3. FR-017: a general read may be answered while its entry waits in a bounded queue. A full queue, or a `sensitive` or `restricted` record in the reply, means the read does not complete.

I could not diff against the G2 text, because only the hash of that version is held. I checked that the three sentences exist and match the feedback. The person re-approves the spec at this gate. The hashes of plan.md, data-model.md, research.md, threat-model.md and test-strategy.md match the pack (**Observed**).

## Earlier findings (pass 1)

| # | Finding | Status |
|---|---|---|
| B1 | hub-wide clearance | Fixed. data-model §6 now tests clearance on every scope (`hubWideClearance`, DEC-F006-19). RS-09 matches F-005. Canaries are added (§11), plus T-VIS-03, T-CAN-02 and threat S-30. |
| B2 | refusals by a user with no role | Fixed. AM-13: the service identity writes every entry, create-only. T-LOG-10 covers the `no_hub_group` account and receipt `role`. T-LOG-11 covers the service identity's limits. DEC-F006-20 added. |
| B3 | repair against AM-09 | Fixed. AM-16 allows two changes only. T-FC-03 and T-FC-04 test them. S-32 added. See worth-fixing item 2. |
| B4 | FR-018 and the 100-id limit | Fixed. Linked entries (`partNumber`, `partCount`), and every part carries the total. The export pages by token. T-LOG-14, T-EXP-02, T-EXP-03. |
| WF CHK025 | self-lockout | Fixed (AM-08, T-SET-07). |
| WF CHK010 | settings read | Fixed (T-SET-06, S-34). |
| WF CHK031 | hidden-field widening | Fixed (AM-09(b), T-SET-08). |
| WF CHK035 | documents of a moved record | Fixed. ADR-006 holds an `IncompleteMove`. T-SCH-06, S-35 and a residual risk with owner F-007. |
| WF R-12 | impact preview | Fixed. Totals only. Production user count is `null`. T-IMP-01 and T-IMP-02. |
| WF R-13 | caller text in the log | Fixed (AM-15, T-RCP-03, S-31). |
| WF export and log-write threat rows | | Fixed (S-28, S-29, AM-14, T-LOG-12, T-LOG-13). |
| WF merge order with F-010 | | Fixed (pack §4). |
| WF decisions table | | Fixed. DEC-F006-19 to -21 added, and the CHK rows are resolved. |

## Blocking
None.

## Worth fixing
- **P6 and BE-10 wording.** `plan.md` Constitution Check P6 marks the two service-identity uses PASS. Constitution P6 says that where a user is present, reads and writes act as that user. BE-10 limits an application-only identity to jobs with no user, and each one must be listed. The log write and the count are made while a user is present. They are a deliberate narrowing (create-only, count-only, refused to user tokens). The product owner decided them in feedback items 2 and 9. Mark P6 as PASS with a named exception, not a plain PASS, and name the BE-10 listing (where the identity is registered) in DEC-F006-20, so the approver sees that a standard is being applied by decision.
- **AM-16 restore against AM-08.** AM-16(1) restores the last saved valid version, which validates only against `access-settings.schema.json`. Say that the restored `identity.hubGroupRoles` must also map a group to `hub_administrator`, or accept that a restore may bring back an older version that does not. Add a case to T-FC-03.
- **Queue lost on restart (AM-14).** Up to 50 general-read entries can be answered and then lost, which is a small gap against FR-015 and FR-017. The pack lists it as a residual risk for the security lead. The security lead should accept it explicitly.
- **Seven checklist items rest only on feedback item 14** (CHK003, CHK027 to CHK030, CHK036, CHK037). The pack flags this. Confirm by approving.
- **Contracts not machine-checked.** The pack says YAML and JSON parse, Spectral, `check_residency.py` and `check_graph_scopes.py` were not run. I did not run them either (my parse attempt was not permitted). Run them before approving. The nullable `type: [integer, 'null']` in `ImpactCounts` and the `$count` path in the overlay are the likeliest failures.
- **Held-move field names** (DEC-F006-21, `srih_incompletemove`) are this plan's own. They are a schema change that needs F-007's plan to confirm them. The pack states this.

## Checked and found sound
- Every plan-feedback-1 decision (items 1 to 14) has a named location in the plan, data model, contract and a test with pass and fail criteria. The pack §2 table matches what I found in the files.
- hub-wide rule, create-only log writer, repair limits, linked entries and export paging are consistent across data-model, test-strategy, threat-model and the pack. I found no contradiction.
- Spec changes are limited to three sentences, each traced to the feedback. The reviewer note offers the option to keep two of them plan-only.
- No new dependency, region, service or Graph scope. The service identity holds no secret. The layering rule is proposed under `pipeline/proposed/`, and no human-owned file was edited by the run (`git status` shows only new feature files and the architecture doc section).
- Threat model has S-26 to S-35 for the new surfaces, with controls and tests.

## Assumed defaults for the approver

| ID | Default |
|---|---|
| DEC-F006-19 | hub-wide clearance is the user's highest per-scope clearance; `general` for a role holder with no team scope |
| DEC-F006-20 | Service identity for log create and impact counts (see worth-fixing item 1) |
| DEC-F006-21 | `IncompleteMove` fields; a `moving` Document is visible only to users who can see both scopes |
| DEC-F006-01 to -18 | Confirmed by feedback item 14, except where items 1 to 12 changed them |

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/006-access-model/spec.md` | G2-approved plus three sentences | `96fd3dc3aafd` |
| `specs/006-access-model/plan.md` | revision 2 | `8fd7005c7514` |
| `specs/006-access-model/data-model.md` | revision 2 | `e993bc7b2b57` |
| `specs/006-access-model/research.md` | revision 2 | `93753b0f1b93` |
| `specs/006-access-model/threat-model.md` | revision 2 | `0ed74a364578` |
| `specs/006-access-model/test-strategy.md` | revision 2 | `c70306aed57e` |
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | not hashed |
| `governance/prompts/reviews/E02`, `E03`; `prompts/independent-review.md` | as in repo | not hashed |
