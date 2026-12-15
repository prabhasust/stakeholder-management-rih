Ready for review

# G3 pack — F-022 Issues, positions and message library — prepared by agent for human review

**Before approving**: this is the pack after plan gate feedback 3 (decision of 8 Dec 2026, applied 15 Dec 2026). The next
review pass must confirm each of the six blocking items against the files (§4) and **re-run E09 on the changed
assistant design** (CR-F022-04, -12). Nothing was committed or pushed.

Approver: architect (held by the product owner under WVR-001); the security lead for ADR-F022-02 to -05 and CR-F022-01,
-03; the compliance owner for D12 (PA-2 open; PA-1 and PA-4 decided), D14 and ADR-F022-06; the product owner and
architect for CR-F022-04 and -12. `spec.md` is **not** changed at this stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/022-issues-positions-and-message/spec.md` (unchanged, G2) | `a09a91dedfbfdc4e9550de26e92871979bafeef0e30691ad22d8dbe236fe2b78` |
| `…/plan.md` | `b80b52b4ee42b38b543596ac3f150cf2b76c46fce9deedd05e6e4774bcd7b4f4` |
| `…/research.md` | `86cc7ab92f846e26a44f3e46f1e5d62385c7e9457b3331c86667dd00b678c7a6` |
| `…/data-model.md` | `ffa2238b3d0eed6c2670de653745f78edcfaefe4cde27a38eb77a6ad85e450e4` |
| `…/quickstart.md` (unchanged) | `6b5a2bc9883cd56abcd42dc71ce73dc867356d24951b30e87b672deb898a3e27` |
| `…/contracts/issues-positions-bff.openapi.yaml` | `ddca89014cd6b21ad1a1af4dd9809a99bf4d34e2cef07bfc7918fc9bc031ae4e` |
| `…/contracts/record-store-delta.md` (D11 / D15 delta) | `e9583bf83e3d1ead2682b95561760737cd044cdd6fe8e69722e82a25c46e8683` |
| `…/contracts/record-store-f022.openapi.yaml` (**new**: the three store actions) | `040fc0dd16967c8a1bc7eb59efef32534ee0407f1f19947faab7dce6145d1e84` |
| `…/contracts/message-library-answer-key.schema.json` (1.1.0) | `cd03d09a6c14c7d58d776ed6fc47b204fa0f4a519e0397ed68b02f563523d0d9` |
| `…/contracts/issues-positions-ui.md` | `c7e0efc683b68a8074f7946cae3403b28ee2af61d203e0f23940d9c340bc48ea` |
| `…/architecture/ADR-F022-01-versions-hold-draft-work.md` | `b1e7e3399555d0581799bfd6bbe976b23b995009952778fdd9b97b14acf5c02d` |
| `…/architecture/ADR-F022-02-draft-audience-in-the-store.md` (unchanged) | `504b3e7a4c06d59f12dd2f681007e8fa571a0e6b00cb5b387e11436b500cbe98` |
| `…/architecture/ADR-F022-03-blind-actions-as-bound-store-actions.md` | `f19ee0a7ebef7cb78deb5b2015de2c636faf21c13223c461a4671a5a16002716` |
| `…/architecture/ADR-F022-04-approval-as-one-change-set.md` (now: store action; file name kept; unchanged) | `d66232629e19ab37a1585c7e34508d13e27a2509fc6b4992b769c6d01242226b` |
| `…/architecture/ADR-F022-05-narrowed-approval-rights.md` (unchanged) | `9dbb3d6642d77d3647df4b198d61bdd2896cabeab87b48856a85f01321d6ee11` |
| `…/architecture/ADR-F022-06-two-new-tables.md` (unchanged) | `28c0095b9c52fe755ba41e5f296cafaf6819aff333b92bdb3b0ef5ac1d80c5a6` |
| `…/architecture/change-requests.md` (CR-F022-01 to -12) | `264ddb4cf901e84af26d42abdb64db117a4ee1cffaca19cb9480a0360cd91412` |
| `…/threat-model.md` (D04) | `0d89aabfdafb30025fb2d1e9ce01dbc1be91ae49186a62f2e133688761a83a29` |
| `…/nfr-verification-plan.md` (D05, template columns; store-call budgets) | `5ad7e935e05a2d882c0f108a59d4651435191b3cdb823d76fd440fd1a6d8db90` |
| `…/test-strategy.md` (D07) | `f3b43cf6e870630d667f007f52a4f2a046bfd1fd043aa2905640770285797e17` |
| `…/privacy-assessment.md` (D12, sections 1 to 7 drafted) | `52eee8ee625e60c5167bf66ce279a9e49fd64c19a2ec47cb9ad20921a8199f40` |
| `…/cost-model.md` (D13, full template) | `835b290c4de4504ff9f1f8440e1a96a56296f8bf721c462563517cb13c65b830` |
| `…/ring-fencing-residency.md` (D14) | `2266867b67a665214fd3813c440b19b69533501283b0267244a3b2abe2c2c355` |
| `…/checklists/spec-changes.md` | `99213b62ac329cff9c15f9bf18bd5aca93e903252dbdc75ce4039b5936ec6314` |
| `docs/architecture/architecture.md` (proposed change: section 31, S1 to S10) | `84d924be1ead8fe4600ee21b31e3e27c1ba99524ea488e13c47b80c5a6abb537` |

Hashes from `check_gate.py --hash` on the files as they are now (**Observed**, 15 Dec 2026). The pack itself is not
hashed. `review/impact.md` has a new section for feedback 3.

## 2. Summary in five lines

1. Issues and the message library: 25 backend doors and 4 screens. **Two new tables** (issue–interaction relation, return reasons). No new package, service or licence.
2. Approval by one named approver. **Every state change is a store action** called as the user; the three actions now have their own contract file (`record-store-f022.openapi.yaml`) and a 409 is never retried (ADR-F022-04; RS-21, RS-22; T-CON-06).
3. Draft privacy on every route: an audience the store sets and enforces (RS-20), re-checked by F-006. A restarted draft is blank **and the store resets the position row's title, type and issue in the same write**, so the new approver finds nothing of a discarded version.
4. Ask: the assistant mock applies the draft-audience rule; the generator adds eight assistant questions with an expected outcome per seeded user; the real assistant's configuration is narrowed to approved content (CR-F022-12).
5. Twelve change requests to earlier features. Outside simulated mode every position operation is refused per port operation until RS-20 to RS-24 and RS-26 exist in the real store **and** sandbox proof that refused writes are recorded is in.

## 3. Trace coverage

- **Covered**: FR-001 to FR-038, NFR-001 to NFR-004 and SC-001 to SC-012. Each has a design element and at least one named test (`plan.md` "Requirement-to-design map"; `test-strategy.md`).
- **Missing**: none.
- **Partly covered**: NFR-001 is quick checks plus the three safeguards the waiver keeps inside the feature (store-call budgets, planted delay, no fonts); load runs wait for the end-to-end pass at F-036 G4 or 31 Mar 2027 (WVR-PERF-01, `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md`). Sandbox proof of the store rules, of the record of refused writes (SC-009: the mock writes a `refused` entry, the real store must match) and of the real assistant's behaviour waits on DEC-F022-05 and CR-F022-12.
- `check_traceability.py` was **not run** at this stage. GTE-SPEC-02 is checked at G4.

## 4. Review results and where each blocking item is fixed

Reviews (`reviews/`): E02/E03 passes 1 and 2; **pass 3: E04, E09, E12, E13, E14**. Pass 3 found 6 blocking items. Gate decision `review/plan-feedback-3.md`. **Not re-reviewed.**

| Blocking item | Fixed in |
|---|---|
| 1 Discarded values on the position row (E13 B-E13-01) | `data-model.md` §2.1, §2.2, §3; `record-store-delta.md` RS-21; ADR-F022-01 (corrected); research R-20 (corrected); T-DRF-08 (planted phrase and discarded issue, five routes); threat T9 and residual R-22-03 (change history accepted); this pack §5 (the line that said "nothing is copied" now says what the store does) |
| 2 Speed safeguards (E04 B1) | `nfr-verification-plan.md` budget table (every door, access-log write counted, F-014's ≤ 8, ≤ 16, ≤ 24 still hold); T-SPEED-02, -03, -04; T-SPEED-01 worst cases; `plan.md` "Performance and reliability" |
| 3 Ask has data to run on (E09 B1) | `data-model.md` §9.1 (AQ-F022-01 to -08 and the outcome table); CR-F022-04, -08; answer-key schema 1.1.0; T-ASK-01 pass rule; T-PACK-06 |
| 4 Assistant mock draft-audience rule (E09 B2) | CR-F022-04; T-ASK-02 |
| 5 What the real assistant may draw on (E09 B3) | CR-F022-12 (configuration 1.1.0, CHANGELOG, the four restrictions, sandbox check; owners architect and product owner); T-CONF-04 |
| 6 Contract for the three store actions (E12 B1) | `contracts/record-store-f022.openapi.yaml`; CR-F022-03 (`vendor-errors.ts`, `failure.ts` with `reason`, `contract.ts`, mock routes); T-CON-06 (all 15 reasons survive, a 409 is not retried) |

All "worth fixing" items of the five reviews are applied (list in `plan.md`, "Plan gate feedback 3"). The decisions of the compliance owner (PA-1, PA-4, SC-009 / R3, WVR-002) and the accepted defaults are in `plan.md`'s decisions table.

## 5. Assumptions and open questions

| ID | Item | Owner | Due |
|---|---|---|---|
| DEC-F022-05 | **[Confirm]** Dataverse mechanism for RS-20 to RS-26 and the three actions; now also: `If-Match` on a bound action, access team per row under MS-17, and how refused calls and writes are recorded | Architect; security lead | Before the first sandbox run |
| DEC-F022-06 | Contract lint **not run** (Spectral not installed); parse of the new `record-store-f022.openapi.yaml` **not run** (T-CTR-01 does it first at implement) | Tech lead | G5 |
| DEC-F022-10 | RS and SCK numbers re-read at rebase (an unmerged F-049 draft also uses RS-20 to RS-25) | Tech lead | Before implement |
| DEC-F022-11 | A Relationship Owner cannot retry a partly saved link set (accepted as stated, plan feedback 3) | Product owner | G3 |
| DEC-F022-12 | Return reason records: no signed-in reader through simulated and sandbox runs (decided); the before-G7 open item (compliance reviewer only, every read logged, correction by appending a row, REG-006) | Compliance owner | Open item recorded before G7 |
| DEC-F022-14 | A named person (product owner) reviews generated wording before the pack is used | Product owner | Before the pack is used; G5 |
| DEC-F022-02, -04, -08 | Pack version; approver personas; message wording | Tech lead; product owner | Before implement; G3 |
| PA-2 | REG-004 applicability | Compliance owner | G3 |
| OI-F022-01 | Relationship owner creates no position | Product owner | Before G7 |
| Peak requests | 200 × 9 = 1,800 store requests in one burst (**Inferred**); platform limit with 50% headroom **[Confirm]** | Architect | Sandbox; F-036 |
| R-22-01, R-22-02, R-22-03 | Real-store rules unconfirmed; Q8 classification freeze; earlier change-history entries remain after a restart (accepted) | Security lead; product owner | G3 |

Decided: DEC-F022-13 (blank draft, plan feedback 2; row reset, feedback 3), PA-1, PA-4, PA-5 / SC-009, WVR-002 coverage. Accepted as stated in feedback 3: Q7, Q8, A-09, DEC-F022-01, -03, -07, -09, -11.

**Readings for the approver to check** (each marked in the files):
- The state check logs action `read`: the log has no `view` value, which feedback 2 gave as an example (`data-model.md` §1.7).
- "Blank" is an empty form: title, type and wording are filled in before the draft is saved (`data-model.md` §2.1).
- A restart is an ordinary version create by the owner, **plus the store's reset of the position row's title, type and issue and of its `audience`** (RS-21 exception). An author of only the discarded draft does not see the position while the new one is open (FR-019).
- Store-call budgets are a **Proposal**: the first measurement may lower a number, not raise it without the tech lead.
- The assistant questions' expected outcomes (`data-model.md` §9.1) say that an audience member who asks about their own draft gets `answer_withheld` and everyone else `no_sources`; a Discarded version is answered to nobody.
- SAF-F022-01's trigger words and marker sentences (`data-model.md` §9.2) are the author's proposal.

**Also for the approver**:
- `review/plan-feedback-1.md` says it was given under DLG-001, but `features_named` in `governance/decisions/agent-delegation.yaml` did not list F-022 at that time (DLG-001 now names F-022 per the base commit `33fb84a9`; the approver confirms).
- The DEC-F016-CR09 record is not in this checkout; its conditions are applied as feedback 1 quotes them.
- The plan and reviews cite the architecture section as "§15"; in `docs/architecture/architecture.md` it is section 31.
- Spec A-06 still says "record pending" for WVR-PERF-01; the record exists. The G2-approved spec is not edited.

## 6. Changes since last approval

No G3 approval yet. Since the pack of feedback 2: the changes for plan feedback 3 (`review/impact.md`). `spec.md` is unchanged since G2.

## 7. Agent self-check

**Rules followed**: no human-owned file edited (`governance/`, `.github/`, `AGENTS.md`, `CLAUDE.md`, `prompts/` untouched; this pack is the one file under `governance/packs/`); no other feature's files edited; outside this folder only `docs/architecture/architecture.md` section 31 and this pack. Nothing committed or pushed.

**Checks run (Observed, 15 Dec 2026)**: `check_gate.py --hash` on the files in §1.

**Not run**: the contract parse of `record-store-f022.openapi.yaml` and of the changed contracts (the sandbox allowed no interpreter one-liner; T-CTR-01 does it first at implement), Spectral, `check_traceability.py`, `check_gate.py --gate G2` and `--baseline`, `check_residency.py` (no new region, service or component was added; the 15 Dec run is not repeated), build, lint, type check, security scan, tests. This is a planning round: no product code changed and WVR-E2E-01 asks for no test suites.

**Stop events**: none. **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Run the next review pass: confirm the six blocking items against the files, re-run E09 on the changed assistant design (CR-F022-04, -12, AQ-F022-01 to -08), and check E04's budgets against the code once it exists.

Waiting for human decision on G3.
