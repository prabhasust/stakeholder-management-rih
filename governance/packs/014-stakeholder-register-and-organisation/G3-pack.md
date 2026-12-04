Ready for review

# G3 pack — F-014 Stakeholder register and organisation structure — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001); security lead and compliance owner for the items
marked. Approving G3 also re-approves the changed `spec.md`, which the G2 record told the plan stage to change
(section 6). Eleven decisions are open for you (section 5).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/014-stakeholder-register-and-organisation/spec.md` (changed; G2 re-approval) | `d1ddc8a81d96d5491a5c3282f9bd9d34cad142a7732df6109e828ad3a2eb9169` |
| `…/plan.md` | `919307337d2a1bb177621c2f6e4d979e568b1d4dde8f89664c43d90072d86ee2` |
| `…/research.md` | `bc83e7e6af449a2a6cc364b0c1d07b60cb732ed1417de03b6655991491f2fd29` |
| `…/data-model.md` | `8e856298fa610ee8d7e23abb1668ee6c987e539b06574a0384b68ce190d8a25c` |
| `…/quickstart.md` | `5580bcd92365607dd77763e55b6146c0ff786838b98746e302a8e51d59c31b6e` |
| `…/contracts/register-bff.openapi.yaml` | `e660a49754f11c63abc36427b968976a7f1f90b0b6c265db3220f0e7f952b3e4` |
| `…/contracts/internal-people-sync.md` | `07272f36f71c2c15b051b548bb95998f60019077eb90177cdc2ce6dbc1fa214f` |
| `…/contracts/register-screens-ui.md` | `28fd8267aaf38823f6525a74e458c28cfc10fa17c2339e1b244cd39ee2e4a94d` |
| `…/contracts/register-answer-key.schema.json` | `3f7189ac3df5799225218b0267d3baa1b313311f42137024db7efc2f5dcc444c` |
| `…/architecture/ADR-F014-01-register-doors-over-f006.md` | `7293c7e105c2ef5c4d980dddb806d5a017e0134b94835d370ee03b2ce833f0db` |
| `…/architecture/ADR-F014-02-owner-changes-as-one-change-set.md` | `4ff58b977f3cc6d5b6991206634d0e9ed556f35e2408ac2b83be301adabe6b6a` |
| `…/architecture/ADR-F014-03-internal-people-sync-after-directory-pickup.md` | `304e1d036e5e1bbaaa5c2ff8f6966d9efb82d02b019e2edbbe9847e29bbac743` |
| `…/architecture/ADR-F014-04-hidden-levels-through-hierarchy-queries-as-the-user.md` | `c445a8b439fa6d6cb6519aef9de96b3e4b4c761976ffe5316232f13c54ccf291` |
| `…/architecture/ADR-F014-05-organisation-type-and-status-as-category-rows.md` | `85d6fd0396c4a4e59328827ed8c0eb2e4c8b8d60c94fcbac8242f765a54caf0d` |
| `…/architecture/ADR-F014-06-organisation-verified-and-source.md` | `30e1fc05d6da1658ee93ec24f721ff0d697780eb0537b10792c091e12474d277` |
| `…/architecture/CR-F014-01-record-store-change-sets-history-hierarchy-directory-sync.md` | `640ad162a2cf48abbc622b26b0b36453b58fa84694e37aa740776d7a4ab1ec74` |
| `…/architecture/CR-F014-02-directory-connector-phone-and-unit.md` | `5b6960ff29e2a22bfcdde2fb87db781c6f9f377aabdd6e5039b4786ab610c02a` |
| `…/architecture/CR-F014-03-shell-feature-pages-and-record-paths.md` | `c8854c49198fb2359147e0ff6d7910164ec4637db4b86f988bfd7ae89382ccde` |
| `…/architecture/CR-F014-04-access-model-directory-owned-internal-people.md` | `6149e9da75dcb0d15e71325790b296556fd99ec951d996a80ee901d8d836e343` |
| `…/architecture/CR-F014-05-record-doors-visible-organisation-and-person-search.md` | `124b97ac7dc21b114b5405d337784768f235cd8bf19b57722b311b3a16450b68` |
| `…/threat-model.md` (D04) | `6e8461d794e08e88ab9fdeff4d946ef6ab9c25a59ec0a8ef3fd74d921fe51ff6` |
| `…/nfr-verification-plan.md` (D05) | `57da833f61c6a1bc9cc227f07fbd5bb2bb9ebbc7d2be4c67f429beab08a7900e` |
| `…/test-strategy.md` (D07) | `e6456131e64b26b90b1f9d82399c61a585dd5217927bfc13fcb70f253c7ac370` |
| `…/connector-impact.md` (D11) | `717c5075b56a6b32ef340edfb4c7c38ddc5148070b3fbf98b2278bfc3f6d8355` |
| `…/privacy-assessment.md` (D12) | `bc33c1acc55d0d33e0636843d72ff27ed729fa44b919ae8a88e1d50230935315` |
| `…/cost-model.md` (D13) | `714e64a149785d802e10572f64f6e1a9d9a0c751dab2a39d54a50f7b51b780b2` |
| `…/ring-fencing-residency.md` (D14) | `cfd92adf98c7c20e098fc2d321efabb221267d82802d9224a53bdbb0e57ae952` |
| `…/checklists/spec-changes.md` | `2c1dc7b30bf1f47967d97c31cc676e57e597948043518b46c92ba581198863a5` |
| `docs/architecture/architecture.md` (proposed change: new §10) | `39a7a301b6b18f60b5b3aa3660ced4f9a3b86e2a583494ef1f07a32da6c152ca` |

Hashes from `python3 governance/scripts/check_gate.py --hash …` on the files as they are now (**Observed**). The pack
itself is not hashed.

## 2. Summary in five lines

- **Register doors.** Twenty doors (9 read, 11 write) in the backend-for-frontend over F-006's read and change
  operations, following F-013's record-door conventions (ADR-F014-01). These are the hub's first business-record
  writes, so they close GAP-F013-01.
- **One primary owner, always.** Create, and every primary-owner change, is one all-or-nothing store change set,
  serialised on the stakeholder's version (ADR-F014-02). Only S&E Lead and Data Steward may change a primary owner,
  read from F-006's one rights matrix (G2 decision 4).
- **No hidden level leaks.** The tree, parent fields, people lists, history and the duplicate check's top
  organisation come from hierarchy queries run as the user. One module maps every organisation reference (ADR-F014-04).
  Planning found that F-013's merged doors return a hidden parent's id today; CR-F014-05 fixes it.
- **Internal people.** They are synced after F-009's pick-up and written by a listed directory-sync identity that may
  only upsert people of type Internal, with no read (ADR-F014-03). They use the existing `hub-wide` scope at
  `general`, and F-006 refuses every user write to them (CR-F014-04; G2 decision 1).
- **Five additive change requests** on merged features: F-005, F-004, F-010, F-006 and F-013. There is no new package
  or service, and cost is zero. Pack 2.6.0 adds the register cases and the answer key, generated by script.

## 3. Trace coverage

- **Covered**: FR-001 to FR-033, NFR-001 to NFR-003 and SC-001 to SC-012 each map to a plan component and at least
  one test (TS-01 to TS-43). See the `plan.md` "Requirement-to-design map" and `test-strategy.md`. **Observed** by
  reading the tables; the trace script runs after tasks.
- **Closed here**: GAP-F013-01, through TS-26.
- **Missing**: none in the plan. Sandbox evidence (NFR-INT-11) is left for a person.

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 014 --gate G2` | **STALE** (**Observed**, run twice, including by the before-plan hook). `spec.md` changed after G2 approval. The cause is the edits the G2 record orders ("the plan stage writes them into spec.md … as its first step"): `checklists/spec-changes.md` SCH-01 to SCH-18. Every edit since the approved version (commit `d66aa01`) is one of G2 decisions 1 to 4. The agent continued under that instruction, as F-013 did, and did not stop under the hook's rule. **If you do not accept that, reject G3 and re-approve G2 first.** |
| `check_gate.py --baseline` | Passed (**Observed**; WVR-001 noted) |
| G2 conditions: F-013 merged; base with catalogue commit `8d1e204` merged | Yes (**Observed**, `git merge-base --is-ancestor`) |
| Contract check (OpenAPI parse with `$ref`s, schema parse, F-013 convention test) | **not run**: running a parser needed a permission this run did not have. It is the first task (P5 Open) |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review (E02, E03) | not run (the agent does not arrange its own review, A1 rule 11) |

## 5. Decisions and open items for you

| ID | Recommendation | Owner | By |
|---|---|---|---|
| DEC-F014-01 | Approve CR-F014-01 (F-005: change sets, history values, hierarchy queries, `whereIn`, organisation `verified`/`source`, directory-sync service use and RS-18) | architect (F-005 owner) | G3 |
| DEC-F014-02 | Approve CR-F014-02 (CON-01 phone and department; no new Graph scope) | architect; security lead consulted | G3 |
| DEC-F014-03 | Approve CR-F014-03 (shell feature pages and record sub-paths) | product owner | G3 |
| DEC-F014-04 | Approve CR-F014-04 (F-006: internal people readable by all, changeable by no user). Reuses `hub-wide`; no new scope | product owner as F-006 owner; security lead | G3 |
| DEC-F014-05 | Organisation types and statuses as category rows; seed statuses "Active", "Inactive" (**Proposal**; the baseline names none) | product owner | G3 |
| DEC-F014-06 | Pack 2.6.0 (additive), every seed re-derived | synthetic-data owner | G3 |
| DEC-F014-07 | Roles seen counts links (two links in one role on one interaction = 2) | product owner | G3 |
| DEC-F014-08 | Accept the duplicate-check timing residual (threat T-04) without padding | security lead | G3 |
| DEC-F014-09 | Approve CR-F014-05 (F-013 doors: visible organisation references; person search fields) | architect (F-013 owner) | G3 |
| DEC-F014-10 | Internal person mapping: department → `branch`, no `organisation` | product owner | G3 |
| DEC-F014-11 | Message wording proposals (`register-screens-ui.md` UI-04, UI-06, UI-07) | product owner | G3 |
| OI-F014-01 | Confirm the vendor facts against the vendor's documentation and in sandbox: `$batch` change sets, column-audit values, `Above`/`Under` trimming, `In`, alternate-key upsert | architect | before G5 |
| OI-F014-02 | `graph-permission-register.yaml`: add the internal-people use to `Directory.Read.All` | security lead (register owner) | before G5 |
| OI-F014-03 | If `sys-001.json` changes, record a new directory review | synthetic-data owner | before G5 |
| OI-F014-04 | Hosted directory-sync managed identity and its Dataverse security role | architect with F-011 | before first sandbox run |
| OI-F014-05 | SIM 3.2 inventory text | SIM 3.2 owner | G7 |
| OI-F014-06 | Proposed glossary terms | glossary owner | G7 batch |
| OI-F014-07 | **G2 condition**: D14 confirmation of FR-020 and the duplicate warning (the draft in `ring-fencing-residency.md` is the agent's assessment, not a confirmation); E09 check on pack content | compliance owner, security lead; reviewer | G3 |

## 6. G2 decisions applied to `spec.md`

All are listed in `checklists/spec-changes.md` (SCH-01 to SCH-18). Two lines are the agent's own wording, and are
marked for you to check:
- SCH-13: the duplicate outcome in FR-031.
- SCH-15: SRIH Relationship Owner is named as refused for primary changes. FS 2.2 "Owned stakeholders" is not "by
  scope"; decision 4 names only the Engager.

## 7. Constitution check

All 20 principles are mapped to controls in `plan.md`.
- **Open**: P5 (contract check is the first task).
- **P6**: the new directory-sync service use is listed, with what it may and may not do.
- **Not applicable**: P8 for AI (no AI runs), with the reason given.

No human-owned file was edited. The agent-context update was skipped, as `AGENTS.md` requires.

## 8. Recommendation

1. Run `/speckit.checklist` and an independent plan review (E02, E03).
2. Decide DEC-F014-01 to DEC-F014-11.
3. Obtain the D14 confirmation (OI-F014-07).
4. Approve G3, which also re-approves the changed `spec.md`.

## Sources used

As `plan.md` "Sources used".

Waiting for human decision on G3.
