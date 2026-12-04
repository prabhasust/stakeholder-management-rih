Ready for review

# G3 pack — F-014 Stakeholder register and organisation structure — prepared by agent for human review (revision 4)

Approver: architect (held by the product owner under WVR-001); security lead and compliance owner for the items
marked. Approving G3 also re-approves the changed `spec.md` (section 6). Revision 2 applied plan gate feedback 1;
revision 3 applied plan gate feedback 2 (history door removed, D14 confirmation due in the G3 approval record, one
`listUnder` fallback, `earlierName` in the assumed defaults). Revision 4 applies plan gate feedback 3
(`specs/014-stakeholder-register-and-organisation/review/plan-feedback-3.md`, 5 Dec 2026): change-history values
(class `security`) are filled only for a separate audit call context never given to a user route; F-006 is unchanged;
the mock's RS-19 matches; TS-44 is the negative test. What changed is in `review/impact.md`. `spec.md` is not changed
by revisions 3 or 4.

**The G3 approval record must carry the D14 confirmation (FR-020; OI-F014-10)**, recorded by the compliance owner and
the security lead. Without it, G3 does not meet FR-020 as written.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/014-stakeholder-register-and-organisation/spec.md` (changed; G2 re-approval) | `b6229c14b70336e6613cffdf2df66f26633b0746bb7ace3c05e5b818ee1b0a19` |
| `…/plan.md` | `f52ff07e23e0994d2a40b1b6b526718866127a729dd32844d04046a0ba07dd7a` |
| `…/research.md` | `673b05e987dd9e33779b31a5ea11c9f41961852e9b9e83960b826d4e505917a6` |
| `…/data-model.md` | `fed0069455148de196fa352f4aa42946412da8e7886a97fbd036680c16c949e2` |
| `…/quickstart.md` | `5580bcd92365607dd77763e55b6146c0ff786838b98746e302a8e51d59c31b6e` |
| `…/contracts/register-bff.openapi.yaml` | `1225110917035dd234d21725899d6f1e4a71bf74ee20d3b44e5caf774be7a768` |
| `…/contracts/internal-people-sync.md` | `07272f36f71c2c15b051b548bb95998f60019077eb90177cdc2ce6dbc1fa214f` |
| `…/contracts/register-screens-ui.md` | `7ac2574bcfdca6683ef20d3fac586afd6fa0e9d9e4a14ec5fbc77bbaaaef1dfc` |
| `…/contracts/register-answer-key.schema.json` | `d1ebd13c2015e630833b7f791e55fdaaad7038f7550c032d1620c519f4af0124` |
| `…/architecture/ADR-F014-01-register-doors-over-f006.md` | `7293c7e105c2ef5c4d980dddb806d5a017e0134b94835d370ee03b2ce833f0db` |
| `…/architecture/ADR-F014-02-owner-changes-as-one-change-set.md` | `4ff58b977f3cc6d5b6991206634d0e9ed556f35e2408ac2b83be301adabe6b6a` |
| `…/architecture/ADR-F014-03-internal-people-sync-after-directory-pickup.md` | `304e1d036e5e1bbaaa5c2ff8f6966d9efb82d02b019e2edbbe9847e29bbac743` |
| `…/architecture/ADR-F014-04-hidden-levels-through-hierarchy-queries-as-the-user.md` | `ed0eee030740b260812862e87c05a1ef4f99b20e5bde9537aad665d501a1243d` |
| `…/architecture/ADR-F014-05-organisation-type-and-status-as-category-rows.md` | `85d6fd0396c4a4e59328827ed8c0eb2e4c8b8d60c94fcbac8242f765a54caf0d` |
| `…/architecture/ADR-F014-06-organisation-verified-and-source.md` | `42968f78422f0557740ac454be4023603765d707f964c11ed9ba15e244c889d3` |
| `…/architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md` | `46ba096856e9e254c6b61f86fb5d4f7630afc7d480438986d8dded80d945a402` |
| `…/architecture/CR-F014-02-directory-connector-phone-and-unit.md` | `5b6960ff29e2a22bfcdde2fb87db781c6f9f377aabdd6e5039b4786ab610c02a` |
| `…/architecture/CR-F014-03-shell-feature-pages-and-record-paths.md` | `c8854c49198fb2359147e0ff6d7910164ec4637db4b86f988bfd7ae89382ccde` |
| `…/architecture/CR-F014-04-access-model-directory-owned-internal-people.md` | `6149e9da75dcb0d15e71325790b296556fd99ec951d996a80ee901d8d836e343` |
| `…/architecture/CR-F014-05-record-doors-visible-organisation-and-person-search.md` | `124b97ac7dc21b114b5405d337784768f235cd8bf19b57722b311b3a16450b68` |
| `…/architecture/CR-F014-06-access-model-confirm-right-and-change-history-class.md` (part A only; file name kept) | `a4a05b1cabf66798ca960e9743a377e0c34510a6f01767424ec3e15b642eabf4` |
| `…/threat-model.md` (D04) | `11f91938523415a5d43247a7b649c99648363d82fd550fec60260e129a79c2df` |
| `…/nfr-verification-plan.md` (D05) | `92657ae9941599519a355c355138a15bac1ec86136a6e79a413e4b3888c98f3e` |
| `…/test-strategy.md` (D07) | `7d51b2608da665aab51995b83c316a95a974a813b46a4ec17b5336756b44cebf` |
| `…/connector-impact.md` (D11) | `752a1aa2461cf49c5e0248f9cc42a154c305bd13f014751f10ecdca7f1d8fac9` |
| `…/privacy-assessment.md` (D12) | `be8343c60b3d2558414e8919db1366eaf461250840df9ea366de1367db9b8669` |
| `…/cost-model.md` (D13) | `714e64a149785d802e10572f64f6e1a9d9a0c751dab2a39d54a50f7b51b780b2` |
| `…/ring-fencing-residency.md` (D14) | `a87225dbab3eaad2d9bb3f6ca13094ccf952eed742e91ea21409c1fe34c1d323` |
| `…/checklists/spec-changes.md` | `7d616b068262e5bdcaa9bc17cdfd9d73b1f0bc1d6b96ebed6da93e0e2a538d71` |
| `…/checklists/requirements.md` | `93515f9d1e24b0d98172ba47e33f2d8f26835511eb48a2eab7b69486d3bf2977` |
| `…/checklists/open-items.md` | `79e57779f1cfccfe0c7b1620687f4d76f58e5a8c90244191f424d4f041bca57c` |
| `…/review/impact.md` | `649af2a13ca2e82633ebae23af5a30ce24cf8cfa9c44d1d09ab16b2717a7e9cd` |
| `docs/architecture/architecture.md` (proposed change: §10) | `25dcb2599512cb08e7d9ed8a615af9cafd083182e645d380a97f91d5b4cf9952` |

Hashes from `shasum -a 256` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **Register doors.** Nineteen doors (8 read, 11 write) over F-006's read and change operations, following F-013's
  record-door conventions (ADR-F014-01). They close GAP-F013-01.
- **One primary owner, always.** Create and every primary-owner change is one all-or-nothing change set on the
  stakeholder's version (ADR-F014-02). Only S&E Lead and Data Steward change a primary owner **or name anyone but
  themselves at create** (DEC-F014-12).
- **No hidden level leaks.** Hierarchy queries run as the user; **every organisation id sent in a request is read
  as the user first and a hidden id is treated exactly as an unknown one** (fixes the existence and placement
  oracle). One fallback: every door that calls the hierarchy queries (tree, duplicate check, organisation page
  roll-up, organisation people, the list's organisation filter) answers 503 outside simulated mode until OI-F014-01
  is confirmed (TS-24).
- **Change history.** Class `security`, the compliance reviewer's only (DEC-F014-13, option (b)); **no F-014 door
  returns it** (plan feedback 2). Users see earlier owners from the assignments and an organisation's earlier name
  from a new stored field. **Enforced by design** (plan feedback 3): CON-08 fills the earlier and new values only for
  a separate `AuditCallContext`, which no user route is given; F-006's `access-reads.readChangeHistory` and
  `ChangeHistoryEntry` are unchanged (action, user, time); the mock's RS-19 gives values to `records-audit` only.
  "Audited" (FR-012, FR-025) is proved by a CON-08 history-values contract test read as that context; TS-44 proves
  business users and every persona get none (CR-F014-01 part B; T-21, T-23).
- **Six additive change requests** (F-005, F-004, F-010, F-006 ×2, F-013). CR-F014-06 (part A only) puts the confirm
  right into F-006's matrix, so no F-014 code tests a role name. No new package, service, scope, data class or cost.

## 3. Trace coverage

- **Covered**: FR-001 to FR-033, NFR-001 to NFR-003 and SC-001 to SC-012 each map to a plan component and at least
  one test (TS-01 to TS-44). **Observed** by reading the tables; the trace script runs after tasks.
- **Closed here**: GAP-F013-01, through TS-26.
- **Carried**: complete organisation roll-up above 300 people, and year-3 volumes, to F-036.

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --gate G2` | not run in this feedback round (applying feedback is not a gated stage, `prompts/apply-feedback.md`). The reviews recorded G2 **STALE** for the expected spec edits (SCH-01 to SCH-23); revisions 3 and 4 add no spec edit |
| Contract parse with `$ref`s | **not run**: a parser needed a permission earlier runs did not have; revision 4 does not change the register contract. The contract has never been machine-parsed; **TS-01 is the first task** (P5 Open). Operation count by text search: 19 `operationId` entries (**Observed**, revision 4) |
| Answer-key schema JSON syntax | passed (`jq empty`, **Observed**, revision 4) |
| Records seed count (item 14) | 7 distinct `accountid`, 8 distinct `contactid` in `data/synthetic/seeds/sys-006.json` (**Observed**) |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review | passes 1 to 3 done (`reviews/plan-review.md`, pass 3; its one blocking finding is decided by plan feedback 3 and applied here); a further pass is not arranged by the agent (A1 rule 11) |

## 5. Decisions and open items for you

Decided by plan feedback 1: DEC-F014-05, -07, -10, -11 (as proposed), DEC-F014-12, DEC-F014-13. Decided by plan
feedback 2: the history door is removed (CR-F014-06 part B with it); OI-F014-10 is due at G3. Decided by plan
feedback 3: history values only for a separate audit call context (DEC-F014-13 enforcement; CR-F014-01 part B, RS-19).

| ID | Recommendation | Owner | By |
|---|---|---|---|
| DEC-F014-01 | Approve CR-F014-01 (F-005; now also `earlierName`/`nameChangedOn`, the hierarchy fallback, and in part B the `AuditCallContext` with mock rule RS-19) | architect (F-005 owner) | G3 |
| DEC-F014-02 | Approve CR-F014-02 | architect; security lead consulted | G3 |
| DEC-F014-03 | Approve CR-F014-03 | product owner | G3 |
| DEC-F014-04 | Approve CR-F014-04 | product owner as F-006 owner; security lead | G3 |
| DEC-F014-06 | Pack 2.6.0 (additive), every seed re-derived | synthetic-data owner | G3 |
| DEC-F014-09 | Approve CR-F014-05 | architect (F-013 owner) | G3 |
| DEC-F014-14 | Approve CR-F014-06 part A (F-006: confirm right as an `approve` grant on unverified stakeholders). Part B removed | product owner as F-006 owner; security lead | G3 |
| DEC-F014-11 (new words) | Confirm the wording added in this revision (UI-03 notes, UI-04 duplicate check unavailable, UI-07 organisation not found) | product owner | G3 |
| OI-F014-01 | Vendor facts in sandbox; until then the one fallback applies to every door that calls the hierarchy queries | architect | before G5 |
| OI-F014-02 to -06 | As revision 1 | as `plan.md` | as `plan.md` |
| OI-F014-07 | E09 check on pack content | reviewer | G3 |
| OI-F014-08 | **G02**: history class against FR-021/FR-012/Story 3 sc. 9; (b) applied, (a) by later CR; name the feature that designs the compliance reviewer's history read with F-006 | compliance owner | open |
| OI-F014-09 | Duplicate-check timing residual (was DEC-F014-08, not accepted) | security lead | before G5 |
| OI-F014-10 | D14 confirmation of FR-020 and the duplicate warning, recorded in the G3 approval record (plan feedback 2 item 2, option (a)); FR-020 unchanged | compliance owner, security lead | **G3** |

Options and recommendations for OI-F014-08 to -10: `checklists/open-items.md`.

### Assumed defaults you confirm by approving

| ID | Default | Where | Contradicts a source? |
|---|---|---|---|
| DEC-F014-05, -07, -10, -11 | As proposed; decided by plan feedback 1 | `plan.md` "Decisions and waivers" | No |
| `earlierName` holds the latest rename only | **Assumption**, most restrictive: business users see only the latest rename (earlier name and date); earlier renames stay in the raw change history | `data-model.md` §1.2; ADR-F014-06 | No (FR-021 asks for "the earlier name and the date") |
| Audit call context (replaces "records mock's audit persona") | **Decided** by plan feedback 3, not an assumption: the CON-08 history-values contract test reads as a separate `AuditCallContext` (`records-audit` under RS-19 in the mock), never a business persona and never given to a user route; a business user and every persona get entries with no `changes` (TS-44) | CR-F014-01 part B; T-21, T-23 | No |
| Audit call context outside simulated mode | **Assumption**, most restrictive: `unavailable` with no store call; F-014 adds no audit credential; the identity and its Dataverse privilege are for the feature named under OI-F014-08 | CR-F014-01 part B; plan assumptions | No |
| `rollUpComplete: false` above 300 visible people | **Proposal**; complete roll-up carried to F-036 | `nfr-verification-plan.md`; UI-03 | No (plan feedback 1 item 6) |
| Create form shows the primary owner read-only | **Assumption**, most restrictive; no new door or field | UI-04 | No |
| Tree capped at 500 nodes, breadth first | **Assumption** | contract `TreeView` | No |
| OI-F014-09 (duplicate timing) | Left open for the security lead before G5 | `checklists/open-items.md` | No: not decided by approval |

## 6. Changes to `spec.md`

SCH-01 to SCH-18 (G2 decisions) as revision 1; SCH-19 to SCH-23 (plan feedback 1: Clarifications session, FR-014,
Story 3 sc. 7, SC-003, Actors row, data table row, A-01 count). **Agent wording** to check: SCH-20 (FR-014). Plan
feedbacks 2 and 3 change nothing in `spec.md`; FR-020 stays "before G3".

## 7. Constitution check

All 20 principles mapped to controls in `plan.md`. **Open**: P5 (contract never machine-parsed; TS-01 first), the
FR-020 confirmation under P7 (OI-F014-10, due in the G3 approval record), the history-class conflict under P8
(OI-F014-08). No human-owned file was
edited; the agent-context update was skipped as `AGENTS.md` requires.

## 8. Recommendation

1. Decide DEC-F014-01 to -04, -06, -09, -14 and the new wording; confirm the assumed defaults in §5.
2. Compliance owner and security lead: record the D14 confirmation (OI-F014-10) in the G3 approval record, after
   reading `ring-fencing-residency.md` points 2 and 5.
3. Note OI-F014-08 and -09 as open with their owners and dates.
4. Approve G3, which also re-approves the changed `spec.md`. The tasks stage then keeps ≤ 40 tasks, one CR per
   task, TS-01 first.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
