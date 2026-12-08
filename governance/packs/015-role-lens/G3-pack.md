Ready for review

# G3 pack — F-015 Role lens — prepared by agent for human review (revision 1)

Approver: architect (held by the product owner under WVR-001); the security lead for ADR-F015-03, ADR-F015-04 and
CR-F015-03; the compliance owner for DEC-F015-05 and the D14 assessment. `spec.md` is **unchanged** at this stage, so
G2 stays valid (`check_gate.py --feature 015 --gate G2` passed, **Observed**, at the start of the stage and again before
this pack).

**Read first**: the plan was made against the base `chore/sdd-factory-setup` at `b97e7df` (F-016 and F-051 merged).
`sdd/F-015` is 173 commits behind it, and an agent may not merge. **DEC-F015-01** asks the coordinator to bring the base
in before `/speckit.tasks`. `docs/architecture/architecture.md` in this branch was made equal to the base and §16 added.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/015-role-lens/spec.md` (unchanged; G2 text) | `f6ce17843085fe0127385148f779349dbd1d990e24ac8b7d9a4a19cd7fec085a` |
| `…/plan.md` | `0452665edc000faebd23d689680a09d029a6f24793829a709cb1e8dc1e322e16` |
| `…/research.md` | `29a09cedfac90af0e2d317c437a5fb5cc31e658ac2ad6e94163be1cd4d13059c` |
| `…/data-model.md` | `dc3832c0d651c2371776bb406822eafd8bec2f55c4ea9e497c00bba3a85361fe` |
| `…/quickstart.md` | `de152b76188ece096db499f69687afacf4a85c19f89cf3f83eaaed9abe86292f` |
| `…/contracts/role-lens-bff.openapi.yaml` | `2509bfe7a1a61158a12704354bebaabe7ce3c324543d923ea46d28f98910ff0c` |
| `…/contracts/role-lens-ui.md` | `9c19848738eb169d0f9fc2a84aa11f614a2f2b758fbc7cb88c6627810e952dcf` |
| `…/contracts/role-lens-answer-key.schema.json` | `9552e81fc225577251925b6c78b7d253e1ddfed75b9e156555ebe17b9e0fd929` |
| `…/architecture/ADR-F015-01-lens-is-a-backend-filter-over-visible-links.md` | `cecdc7388e2e481087dba69a8763a4ecf6aa70c2eb0723b8ba9329a36f833d30` |
| `…/architecture/ADR-F015-02-lens-choice-as-a-session-mark.md` | `3ffb0770405dd69990b7dc4643de93e9f05bd566350edefd952f439dc2c17cd8` |
| `…/architecture/ADR-F015-03-hidden-roleless-link-second-yes-or-no.md` | `3b2364bef81c89edb67e101d09f02bd13193580e2f0e4c851f759e433e502c24` |
| `…/architecture/ADR-F015-04-suggestion-takes-the-stricter-access-of-target-and-person.md` | `65312a626f8b2ff16d770dc908cd41ed5bc423067664b795f91a371c615bcfc7` |
| `…/architecture/ADR-F015-05-suggestion-decisions-saved-with-the-links.md` | `ef23cea6366fb71f13e98cd712ebef3f62ecfc302508b8a23b9ad3addd86905f` |
| `…/architecture/ADR-F015-06-lens-coverage-check.md` | `af73a9de792db445bfcf91f726e5a216ac84605c5b9070c0b14996e140be92ea` |
| `…/architecture/CR-F015-01-interaction-doors-lens-and-suggestions.md` | `ad826440fbc5a3fd3e005eb72d12b2787759ea91fa27ea4ba7d08aa7bc492373` |
| `…/architecture/CR-F015-02-records-and-register-doors-lens-markers.md` | `445f82c2ffa988f94b92257b859b09b70b8ca9ed8706c36b4ef3b447940c656e` |
| `…/architecture/CR-F015-03-record-store-suggestion-person-and-hidden-roleless-links.md` | `10e49cb018991a87981f3bb273ae89e4243cf1eac88434437271e475599dd9bc` |
| `…/architecture/CR-F015-04-probe-surfaces-session-marks-and-design-system.md` | `e2d1884a027985ef5a15ceadbcf69a96e0e5cfc2af043262ab65622df7c10031` |
| `…/architecture/CR-F015-05-ai-field-mode-reader.md` | `11b2ff6553eed41979b14e1343372ff58f7ba654dee710cc2b12610b789e37ba` |
| `…/threat-model.md` (D04) | `a0d1cdf0891617ce7c6b4e29b5e09f5bd2ee7f6377aa463251ae890a1fb114f0` |
| `…/nfr-verification-plan.md` (D05) | `65aca759a2b6e78ef464b176635bf102d33b9b2872444174ead18e4cd96696ec` |
| `…/test-strategy.md` (D07) | `9be6c343fc2ae502b8cb2f2ea5339ac4a52624ecf4507d3d6c1451259b261fe6` |
| `…/connector-impact.md` (D11) | `d5f8bbadfab4be02c79b392351054f8deb60ef7a45f017413b818ff5d80fd020` |
| `…/privacy-assessment.md` (D12) | `c8eccc403f57879af15cd9f82ae2e28d311a97629a58534f2966a4e6e544757c` |
| `…/cost-model.md` (D13) | `1c94dfec151a62392b0e8e2d6603aa37cdbf60fb37550b7343090c86679fdd98` |
| `…/ring-fencing-residency.md` (D14) | `8f2ee9fdfb1702d34e35fff091d8042d4685f00fe3bc1387ed254af173f2e193` |
| `…/checklists/open-items.md` | `2352183245d81c35737dab5d65c4707e4dbd170cf1c4cadcf53998e81f4672e7` |
| `…/checklists/spec-changes.md` (none) | `6f77db08cb1c571c7ed97c0e11d3593d26ffab64abf2c7a901ddf3eacbcab6b8` |
| `docs/architecture/architecture.md` (base text + new §16) | `8e6ec451196478d5c9b8cdc6af42bd40887dc9f0f545404e29f40241b53cabef` |

Hashes from `shasum -a 256` on the files as they are now (**Observed**); `check_gate.py --hash` gave the same values
for `plan.md`, `role-lens-bff.openapi.yaml` and `architecture.md` (**Observed**). The pack itself is not hashed.

## 2. Summary

- **One lens rule in the backend** (ADR-F015-01): "a record has role X" when a link the user may open holds X, worked
  out over links read as the signed-in user, before any cut, page or count. The timeline reuses F-016's role filter.
- **Eight surfaces** (LS-01 to LS-08): person and organisation pages (Summary lists, count tiles, Interactions
  timeline), the removed-interactions lists, F-013's proving lists and proving timeline. Home has no pills (OI-F015-02).
- **One shared `RoleLens`** (two `FilterPills` groups, "All contexts"), kept as a browser session mark cleared at
  sign-out (ADR-F015-02). Roles from a new door that also offers retired roles held by a visible link.
- **Suggested roles in F-016's form** (ADR-F015-05): a new read door; the save takes the user's decisions, derives the
  role source and records each outcome in the same change set.
- **OI-F015-04 answered** (ADR-F015-03): F-016's hidden-links question gives a second yes or no, so a hidden link with no
  role gets the missing-role sentence. F-016 already refuses such a confirm, but with a different sentence.
- **OI-F015-07 answered** (ADR-F015-04): a `suggestedPerson` column and store rule RS-21 bind every reader of a
  suggestion, reports and AI sources included.
- **Coverage check** (ADR-F015-06): a contract marker on every six-type read door, plus a rendered-route check.
- **Pack 2.13.0**: 7 new interactions (six Draft, one Confirmed), everything else reused; OI-F015-05 closed (R-14).
- **Five change requests**, all additive; CR-F015-03 A is a schema change (new column and rule). No new package,
  service, scope, data class or cost.

## 3. Trace coverage

FR-001 to FR-022, NFR-001 to NFR-003 and SC-001 to SC-009 each map to a component and at least one test (TS-01 to
TS-26), `plan.md` "Requirement-to-design map" (**Observed** by reading; the trace script runs after tasks). The G2
condition on FR-018 item 7 is met by seed case `RL-CAPTURE-OUTCOME-HIDDEN` and TS-16.

## 4. Checks run

| Check | Result |
|---|---|
| `check_gate.py --feature 015 --gate G2` | **passed** (Observed) |
| `check_gate.py --baseline` | **passed** (Observed) |
| Contract parse with `$ref`s | **not run**: the YAML parser needed a permission this run did not have. Text count: 3 `operationId`, 7 `additionalProperties: false` (Observed). Referenced schema names in F-006, F-014 and F-016 contracts exist on the base (Observed with `git grep`). **TS-01 is the first task** (P5 Open) |
| Answer-key schema JSON syntax | passed (`jq empty`, Observed) |
| `.specify/scripts/bash/setup-plan.sh --json` | **not run** (needed approval this run did not have); the plan files were created by hand in the same folder |
| build, test, lint, type check, scan | not run (no code changed) |
| Independent plan review | not arranged by the agent (A1 rule 11) |

## 5. Decisions and open items for you

| ID | Recommendation | Owner | By |
|---|---|---|---|
| DEC-F015-01 | Bring the base into `sdd/F-015` (merge `chore/sdd-factory-setup`); keep the base text plus §16 in `architecture.md` | coordinator | before `/speckit.tasks` |
| ADR-F015-03 / CR-F015-03 B | Approve the second yes or no from `srih_HasHiddenLinks` under ADR-F016-09's conditions (DEC-F015-02 for the Dataverse rule) | architect; security lead | G3 |
| ADR-F015-04 / CR-F015-03 A | Approve `suggestedPerson` + RS-21 (DEC-F015-03 for the Dataverse rule) | architect; security lead; compliance owner | G3 |
| CR-F015-01 | Approve F-016 contract 1.1.0 (lens on the timeline and removed list; suggestion inputs; confirm order) | product owner as F-016 owner | G3 |
| CR-F015-02 | Approve lens parameters on `listRecords`, RDC-14 and markers on F-014 doors | architect | G3 |
| CR-F015-04, CR-F015-05 | Approve probe and surface entries, the session mark, design-system rows, the F-019 reader export | product owner; architect | G3 |
| DEC-F015-05 | REG-003 and REG-004 applicability (recommend: not profiling) | compliance owner | G3 |
| DEC-F015-06 | Confirm who holds the cost-owner role (assumed product owner) | approver | G3 |
| P-12 | Count tiles follow the lens (recommend yes) | product owner | G3 |
| DEC-F015-04 | If a six type has no seed record, the step adds one | implementer; reviewed at G4 | G4 |
| OI-F015-08 | Role-filtered lists at scale | architect | F-021 plan |
| OI-F015-01, -02, -03, -06 | Unchanged from the spec; not blocking | as listed in `plan.md` | as listed |

### Assumed defaults you confirm by approving

| ID | Default | Where | Contradicts a source? |
|---|---|---|---|
| Lens choice scope | per browser tab; kept on reload; cleared at sign-out | ADR-F015-02 | No |
| Role ceiling | at most 5,000 visible links read per chosen role; beyond that the list says it may be incomplete (W-15) | R-06 | No |
| Settings unreadable | suggestions read, and save or confirm of a draft with suggestions, answer 503 (fail closed) | R-11 | No |
| Placeholder client role | one more placeholder client role named in the pack under WVR-002 | data-model §5 | No (A-04) |
| Empty-state words | W-08 "None of the records you can see had someone in the chosen role." | `role-lens-ui.md` §3 | No (Proposal wording) |

## 6. Changes to `spec.md`

None (`checklists/spec-changes.md`).

## 7. Constitution check

All 21 principles of constitution 1.5.0 mapped to controls in `plan.md`. **Open**: P5 (contract not machine-parsed;
TS-01 first), P7 real-store parts (DEC-F015-02, DEC-F015-03), P8 (DEC-F015-05), P12 timing (WVR-PERF-01). P21 is met at
plan level by the pictures matrix in `role-lens-ui.md` §6. No human-owned file was edited; the agent-context update was
skipped as `AGENTS.md` requires.

## 8. Recommendation

1. Run `/speckit.checklist`.
2. Decide the CRs, ADR-F015-03 and ADR-F015-04 (security lead), DEC-F015-05, DEC-F015-06 and P-12.
3. Have the coordinator carry out DEC-F015-01 before `/speckit.tasks`.
4. Approve G3. The tasks stage then keeps TS-01 first and one CR per task.

## Sources used

As `plan.md` "Sources used" and `research.md` "Sources used".

Waiting for human decision on G3.
