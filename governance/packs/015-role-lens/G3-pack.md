Ready for review

# G3 pack — F-015 Role lens — prepared by agent for human review (revision 2)

Approver: architect (held by the product owner under WVR-001); the security lead for ADR-F015-03, ADR-F015-04 and
CR-F015-03; the compliance owner for DEC-F015-05 and the D14 assessment. `spec.md` is **unchanged** (same hash as the
G2 text).

**The one item for the owner: DEC-F015-05** (is the lens or a role suggestion "profiling" under REG-003 and REG-004?
Recommendation: no). It is open and the plan does not mark it decided.

## 0. What changed since revision 1 (plan feedback 1)

| Finding | Now |
|---|---|
| B1 scope change | The scope-change action (mock and real) re-sets suggestions by RS-21 when the target **or** the person moves; threat T-17, test TS-27 (rows made through the store); real action added to DEC-F015-03 |
| B2 other timeline kinds | Lens support is part of the entry-kind contract; a kind without `supportsLens` is left out while a role is chosen |
| B3 coverage check | Every served read door carries a marker; all existing doors listed (CR-F015-02 C); self-test uses an unmarked door |
| B4 large captured draft | Shown suggestions capped at `max(0, floor((39 - K - K0) / 2))`, at most 19, so a full save fits 60 writes; FR-011 unchanged |
| B5 seed case | Person G is Network `sensitive`; reader `network-general` |
| Worth fixing (12) | All applied: lost-reply retry, three more refusals, RS-21 write refusals, 30-id reads and `maxPages` 50, no "none found" before the last page, order and cursor of filtered lists, a chosen retired role stays, role split over all created records, how seed items are chosen, W-18 leads to "try again", backend sets `time`, contract parsed |

Also found and fixed while doing this: **the contract in revision 1 did not parse** (an unquoted ": " in a
description); no operation declared `security`, which the Spectral rules require; keyword search on the proving lists
would have dropped the lens (`searchRecords` now takes it); quickstart Q9 signed in as the wrong user.

The base is now in the branch (`9c46ed07`, DEC-F015-01 done). Defaults confirmed by the coordinator under DLG-001:
ADR-F015-02, the 5,000-link ceiling, fail closed, P-12, the placeholder client role, W-08's words, DEC-F015-06.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/015-role-lens/spec.md` (unchanged) | `f6ce17843085fe0127385148f779349dbd1d990e24ac8b7d9a4a19cd7fec085a` |
| `…/plan.md` | `b84c204d8ea309bdbb1ba578d78bc27b7cc8554c81a9000b58e6827f0aa956d1` |
| `…/research.md` | `95f45e76d3250aa3b2e068724cc58f4d6c0211a60f08b7795c5cde149fed407c` |
| `…/data-model.md` | `c848f3e4bcd69076b87dfa9bb9239ba8b6c75e9a41079f460859547d78585778` |
| `…/quickstart.md` | `bb24b33be33e2c3a373ba38f501cafe3ad9db020931df391ec03273d8e3710b4` |
| `…/contracts/role-lens-bff.openapi.yaml` | `6e4a905e9d696ee803aaa83869bbd70a0fe71f58826658d7a42cdde02ce9dba1` |
| `…/contracts/role-lens-ui.md` | `a1bf1ba6d1cd23d5e799fcae94709d575586fee6ef65341509e6fce00d8273cd` |
| `…/contracts/role-lens-answer-key.schema.json` | `9552e81fc225577251925b6c78b7d253e1ddfed75b9e156555ebe17b9e0fd929` |
| `…/architecture/ADR-F015-01-…` | `cecdc7388e2e481087dba69a8763a4ecf6aa70c2eb0723b8ba9329a36f833d30` |
| `…/architecture/ADR-F015-02-…` | `3ffb0770405dd69990b7dc4643de93e9f05bd566350edefd952f439dc2c17cd8` |
| `…/architecture/ADR-F015-03-…` | `3b2364bef81c89edb67e101d09f02bd13193580e2f0e4c851f759e433e502c24` |
| `…/architecture/ADR-F015-04-…` | `c7bce0dc4f5c6cbb24c590edcbec123d92ee83939f8e25bcb73cc5b8c9572511` |
| `…/architecture/ADR-F015-05-…` | `ada60808624451745207f064f8ce43580ef32e512a1f24e4cedc24bc329ecee6` |
| `…/architecture/ADR-F015-06-…` | `b7b63a38b0420136af7df6f56daed62958628604f1ad876f72adf3a5ecfd646f` |
| `…/architecture/CR-F015-01-…` | `cae773ac4726f59ea93eb8902ba74bae756f90e869630c997e81a12baf6b015a` |
| `…/architecture/CR-F015-02-…` | `74ba30b6626e3d5b85caebaeff76d3dbde47ed5e796e3582d0e58b727eb0172f` |
| `…/architecture/CR-F015-03-…` | `f1acb28278689882af92eb6610b7cb2fc78909634324ea5b7440097c331e601a` |
| `…/architecture/CR-F015-04-…` | `72a9b7daec993c9331a2420ae01cf2c3800facc47e9fbe431e7acbffe84d9612` |
| `…/architecture/CR-F015-05-…` | `11b2ff6553eed41979b14e1343372ff58f7ba654dee710cc2b12610b789e37ba` |
| `…/threat-model.md` (D04) | `b3b53b1401d138fa216f7385e18fa3d509ac876dd009a26f3d70650c39b5135d` |
| `…/nfr-verification-plan.md` (D05) | `8a28b8ae195b93347c97ad5566a1d5c738febe5613c448ddf30ae42a464ede3a` |
| `…/test-strategy.md` (D07) | `643235a0d562a30d33a59f495a82172bd4ead19dad715a0d5bb1e8e3d83df19b` |
| `…/connector-impact.md` (D11) | `1599273b3d65ed8a6febf94c19a766cd08d6b2291bdcfb1d7adea126641253ba` |
| `…/privacy-assessment.md` (D12) | `c8eccc403f57879af15cd9f82ae2e28d311a97629a58534f2966a4e6e544757c` |
| `…/cost-model.md` (D13) | `1c94dfec151a62392b0e8e2d6603aa37cdbf60fb37550b7343090c86679fdd98` |
| `…/ring-fencing-residency.md` (D14) | `6bbbb206918322d2d6f72400191441c962c0c170dcc90ad0a5902e03e693975a` |
| `…/checklists/open-items.md` | `77f2b305fea3e92f1127dd17a816347953976c79ac49040468518375522a5c2d` |
| `…/checklists/spec-changes.md` (none) | `6f77db08cb1c571c7ed97c0e11d3593d26ffab64abf2c7a901ddf3eacbcab6b8` |
| `docs/architecture/architecture.md` (base + §16) | `bae45157ec223064c60fbb5a327356ac487017c983973c5294d79f73e1530f80` |

Hashes from `shasum -a 256` on the files as they are now (**Observed**). The pack itself is not hashed.

## 2. Summary

- **One lens rule in the backend** (ADR-F015-01), over links read as the signed-in user, before any cut, page or count.
- **Eight surfaces** (LS-01 to LS-08). Home has no pills (OI-F015-02). One shared `RoleLens`, kept for the browser
  session and cleared at sign-out (ADR-F015-02).
- **Suggested roles in F-016's form** (ADR-F015-05), saved with the links in one change set, capped so a save fits.
- **Hidden link with no role** gets the missing-role sentence (ADR-F015-03).
- **`suggestedPerson` and store rule RS-21** bind every reader of a suggestion, also after a scope change
  (ADR-F015-04).
- **Coverage check**: a marker on every served read door, plus a rendered-route check (ADR-F015-06).
- **Pack 2.13.0**: 7 new interactions; everything else reused.
- **Five change requests.** CR-F015-03 A changes a schema (new column and rule) and the behaviour of the scope-change
  action. No new package, service, Graph scope, data class or cost.

## 3. Trace coverage

FR-001 to FR-022, NFR-001 to NFR-003 and SC-001 to SC-009 each map to a component and at least one test (TS-01 to
TS-27), `plan.md` "Requirement-to-design map" (**Observed** by reading; the trace script runs after tasks). The G2
condition on FR-018 item 7 is met by seed case `RL-CAPTURE-OUTCOME-HIDDEN` and TS-16.

## 4. Checks run (this round; no product code changed)

| Check | Result |
|---|---|
| Contract parse and `$ref` resolution | **passed**: 54 references, 0 broken (**Observed**, a temporary Vitest file, deleted afterwards) |
| Spectral, `.spectral.yaml` | **not run**: the command needed a permission this run did not have. To run: `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/015-role-lens/contracts/role-lens-bff.openapi.yaml --ruleset .spectral.yaml` |
| `npm run build`, `npm run lint`, `npm run type-check` | passed (**Observed**) |
| Security scan `tests/security/foundation-scan.test.ts` | passed, 6 of 6 (**Observed**); `gitleaks` not run (a person runs it) |
| `npm test -- --changed chore/sdd-factory-setup` | no test files affected (**Observed**) |
| Browser smoke set (WVR-E2E-01, seven specs) | 55 passed, 2 skipped (**Observed**); tracked `test-results/` files restored |
| `check_gate.py` | not run this round (`prompts/apply-feedback.md`) |
| `.specify/scripts/bash/setup-plan.sh` | not run; the plan files were created by hand in the same folder, and running it now could overwrite `plan.md` |

## 5. Decisions

| ID | Recommendation | Owner | By |
|---|---|---|---|
| **DEC-F015-05** | **Not profiling** | **compliance owner** | **G3** |
| ADR-F015-01 to -06, CR-F015-01 to -05 | Approve with this gate | architect; product owner as owner of the changed artefacts | G3 |
| ADR-F015-03, -04 and CR-F015-03 | Approve | security lead (WVR-001) | G3 |
| DEC-F015-02, DEC-F015-03 | Not needed to approve G3: the security lead reviews the real Dataverse rules before any sandbox build, and a person tests them | security lead | before sandbox build |
| OI-F015-08 | Role-filtered lists at scale | architect | F-021 plan |
| OI-F015-01, -02, -03, -06 | Unchanged; not blocking | as in `plan.md` | as listed |

## 6. Changes to `spec.md`

None (`checklists/spec-changes.md`).

## 7. Constitution check

All 21 principles of constitution 1.5.0 are mapped in `plan.md`. **Open**: P5 (Spectral not run), P7 real-store parts
(DEC-F015-02, DEC-F015-03), P8 (DEC-F015-05), P12 timing (WVR-PERF-01). Mock results are early warning, never proof. No
human-owned file was edited.

## 8. Recommendation

1. Run the Spectral command above, or accept that CI runs it on the pull request.
2. Decide DEC-F015-05.
3. Approve G3. The tasks stage keeps TS-01 first and one CR per task.

## Sources used

As `plan.md` "Sources used" and `research.md` "Sources used".

Waiting for human decision on G3.
