Ready for review

# G3 pack — F-031 Data quality, stewardship and weekly digest — prepared by agent for human review

**Approver**: architect. Under WVR-001 the product owner holds the role (also security lead and compliance owner).
**DEC-F031-01 (CR-F031-01) is the owner's own decision**: it touches the data handling scope of the digest notice
(FR-016, Q1, Q8), which is not delegated (FB3-7). No agent may decide it.

**Before you approve**: `check_gate.py --feature 031 --gate G2` reports **GATE CHECK PASSED** and `check_gate.py
--baseline` reports **GATE CHECK PASSED** (both **Observed**, this session). `spec.md` is unchanged since G2
(`da35b4f06d32`), so no spec re-approval is needed. The agent stopped after writing this pack and did not start the
checklist or tasks stage.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/031-data-quality-stewardship-and/plan.md` | `d21a2dff3a22c505e678265b1587b5386c0d52af844855fc36d37291c272b2ee` |
| `…/research.md` | `54fe3a423e612b888f92a4a43893c081b00f1759e5a1fe04ac2c30fa77c6e11f` |
| `…/data-model.md` | `6ada8ba603074f32509b1209eb3b59b7c14732e9e819ed7fd92ecb76edfb89a4` |
| `…/quickstart.md` | `a63a8ee5b3d5ac2931101fd8faa57ec6affe77fa0e8deb1a2ee9b3120072d7d2` |
| `…/contracts/data-quality-bff.openapi.yaml` | `3769305d66f9b486f3436f703b8a832b077bbf5810dbce94ada9de93672ebe9b` |
| `…/contracts/digest-notice-job.md` | `320e8f3bff24b9fc70bb94e61d1b08b60beb9b1f2e841aded9fe76c125f64aa4` |
| `…/contracts/internal-person-status.md` | `7dbc3f38d45d93c4903e9fd2ff6cf55105e55035c7c161aaa0210bf056056a94` |
| `…/contracts/data-quality-screens-ui.md` | `72e452fb75df3a589cc8af132e8ba802babc60be94e050bb33fdd44474b55015` |
| `…/contracts/data-quality-answer-key.schema.json` | `660bf79ad6f2a5e1622889daec6d80b4ba7800edd7ec0cad537cdf9934989415` |
| `…/architecture/ADR-F031-01-steward-as-a-field-on-the-record.md` | `7698a30408f04280823a1e5369a725d9e867d62d76c2265d3757640220cff78e` |
| `…/architecture/ADR-F031-02-digest-dates-on-the-records.md` | `58e4970aaca8015151f4e3a060a413ca980d077f594d9d837f6057209067ec77` |
| `…/architecture/ADR-F031-03-worked-out-per-request-as-the-user.md` | `844de3567bfc57ed1f9b97210ae12453f6f6bebcf299a67b07038591e36c5aa5` |
| `…/architecture/ADR-F031-04-weekly-notice-job-five-minute-check.md` | `13d63544b3a2ce3112cfe21fdf58c2e96ae2b4fe2e28d9125b756c630ced9139` |
| `…/architecture/ADR-F031-05-digest-choice-table.md` | `7255a4ac79f31eeea34aa7ed27426fc33bf74f47a5c0f72ffb7bbf160f2d7cd3` |
| `…/architecture/ADR-F031-06-internal-person-status-from-pickup-events.md` | `a1ee1ddbde49afdbbf5fb7584ab63b6bdb5060a12c930176883cceac24656bc8` |
| `…/architecture/CR-F031-01-no-user-settings-read.md` | `fc01705a54427ecfe22cabd3807343cc0e3b5e26671e6995ec3f24ba25f06bb8` |
| `…/architecture/CR-F031-02-record-store-fields-and-digest-choice-table.md` | `963a776227302d3a30fe64cfcfbf518bc99038b557574626ef002b69b0bf15c5` |
| `…/architecture/CR-F031-03-access-model-recertify-grant.md` | `9e6b8a8758a0fe4911d2d2ba9123978d20e593bd2b13585d9c9f0564df750f83` |
| `…/architecture/CR-F031-04-register-sync-status-page-section-and-create-review-date.md` | `5e4d43a404c0dba6116884877dd8d8d39e7d4c638f5af707fc8ba936ba03d8ff` |
| `…/architecture/CR-F031-05-pickup-listener-receives-the-run.md` | `289083ed59b1c2b33ee4465cbe01bb33e97bfcd8a89eca1a4df8fa83747edd9d` |
| `…/architecture/CR-F031-06-confirmed-on-on-every-confirm-path.md` | `ad18aa765a83e9542b38547c8f471c97fc72f27c802ce4b56b996a44c2f88c5a` |
| `…/architecture/CR-F031-07-settings-catalogue-digest-channel-and-completeness.md` | `9afc1aeac890bf285ef5a7383f20331a7fcdaf67acb8a0d509a059c3d2cea206` |
| `…/architecture/CR-F031-08-navigation-and-profile-page.md` | `b8089ed29119f93498702e9e5e441c4887c6e9a136b83738ed70677a7359aaa7` |
| `…/architecture/CR-F031-09-probe-ring-fence-served-contracts-and-triggers.md` | `93d68cd5fcda2c8d2256fd31435b8f0d39e5d20ff606abf3e21e1b2214c9f608` |
| `…/architecture/CR-F031-10-pack-generator-data-quality-step.md` | `89b485cf709d11b759770d27637317eef504c7b8ab8040ac0820801ff018d9a2` |
| `…/architecture/CR-F031-11-background-notice-outbox-and-job.md` | `0faa345e2ab6f428593773994675335d32e5698ab0ad910808d382c139513f8a` |
| `…/threat-model.md` (D04) | `aaba1175930692d0f0cab5812971c2dd32791af9b799d7ace8aec5440a5f954b` |
| `…/nfr-verification-plan.md` (D05) | `8c95c1307f93ee6ecdc3fad2880a3e2d93e73419d17f40d01c091f7fdca63d71` |
| `…/test-strategy.md` (D07) | `16137c5cb618cc3a121809f80e5fb61ef4f7fef4ac62e8637633a2596d69027e` |
| `…/connector-impact.md` (D11) | `e1925ec468598b9ce3b89945497af83f7b6b042d0db4b09d8896f5f97a050611` |
| `…/privacy-assessment.md` (D12) | `24a9a9ec65a1fd67ee8889c87010be3481129d1d838f16d723a53d3f75bde0fb` |
| `…/cost-model.md` (D13) | `4f185394bf1eac4b18b16ff15a2a4e97a943e59685ff5a66953162cd55d63d5c` |
| `…/ring-fencing-residency.md` (D14) | `3e3392b920f7d3a69987aed688580291a744596ad3196b71c414092b898b0638` |
| `…/spec.md` (unchanged since G2) | `da35b4f06d3220fe54a773158346eaf837cbebc0a31ee7750fb03057cdc6a875` |
| `docs/architecture/architecture.md` (proposed change: new §31, D10) | `4b04aa1b7d7d17eb20e7fabd5a5a80e6c7c7bb26af6f2e5c984a2bab63fd83f3` |

Hashes from `sha256sum` on the files as they are now (**Observed**). This pack itself is not hashed.

## 2. Summary

- **Stewards** are a field on the record for person, organisation, issue and position (ADR-F031-01; issue and position
  gain the field by CR-F031-02). Assign through one door; eligibility from the named user's own access (F-014's
  `accessOfNamedUser`, reused).
- **Data quality page and record section**: five lists, four measures, stale flags, leaver handover, all worked out per
  request as the signed-in user (ADR-F031-03); nothing derived is stored; pure rules in a new shared package
  `packages/data-quality-rules`. The hub administrator sees nothing, not even a count (G2 option C).
- **Recertify** needs a new F-006 grant condition `recertify` held by the data steward (CR-F031-03).
- **Weekly digest**, built when opened, from three dates on the records (`confirmedOn`, `modifiedOn`, `lastRecertifiedOn`);
  the change history is never read (ADR-F031-02).
- **Weekly notice job**: every 5 minutes in F-012's background service, one request per user per digest week, put in an
  outbox for F-032 to send (ADR-F031-04, CR-F031-11). Its inputs need **CR-F031-01** (below).
- **Digest choice**: new owner-only table `srih_digestchoice`, a card on the profile page (ADR-F031-05).
- **Moved / Left / Active** on internal people from directory pick-up events (ADR-F031-06, CR-F031-04 A, CR-F031-05).
- **Pack 2.31.0** with every FR-025 case and a data quality answer key (CR-F031-10).
- No new package, external service, Graph scope, region, AI or cost. Eleven change requests on merged features'
  artifacts, all additive.

## 3. Trace coverage

FR-001 to FR-029, NFR-001 to NFR-005 and SC-001 to SC-012 each map to a component and at least one test row (plan.md
"Requirement-to-design map"; `test-strategy.md` TS-01 to TS-47). No requirement is unmapped (**Inferred** from the map;
`speckit-govgates-trace` not run).

## 4. Review results

No independent E-review was run at this stage. Recommended: `/speckit.checklist`, then an E-review of the access design
(TS-03, TS-04, TS-16, TS-41) and CR-F031-01.

## 5. Decisions for you, assumptions and open questions (with owners)

| ID | What you decide | Owner |
|---|---|---|
| **DEC-F031-01** | CR-F031-01: **option B** (recommended: a listed read-only no-user read of four setting rows and the digest choices, mock rule RS-38; one FR-016 sentence and the catalogue words change) or **option A** (copies forwarded by the backend; FR-009's mover rule then reported not met). Plan "If CR-F031-01 is refused" lists what changes | **product owner** (not delegated, FB3-7) |
| DEC-F031-02 to DEC-F031-11 | Approve CR-F031-02 to CR-F031-11 | as plan "Decisions and waivers" |
| DEC-F031-12 to DEC-F031-17 | Proposals: message wording; the `se_lead` section test; review state shown to all who may open; month arithmetic; measure rounding; list order | product owner / architect |
| OI-F031-02 | Real store role for the no-user identity (option B) | architect with F-011; security lead |
| OI-F031-03 | D12 decision; REG-003 and REG-004 applicability | compliance owner |
| OI-F031-04 | D14 confirmation for the surfaces and the notice | compliance owner; security lead |
| OI-F031-05 | Dataverse `modifiedon` behaviour | architect, before G5 |
| OI-F031-06 | A mover split across two pick-ups | product owner; security lead, before G5 |
| OI-F031-07 | New directory review if `sys-001.json` changes | synthetic-data owner, before G5 |
| OI-F031-08 | `graph-permission-register.yaml` `used_by` for the notice job (human-owned; no new scope) | security lead, before G5 |
| OI-F031-09 | Spec Q9, what clears Moved: option 1 applied, assumed - pending review | product owner |

Assumptions are listed in plan.md under "Assumptions taken"; each is the most restrictive reading.

## 6. Changes since last approval

`spec.md` is unchanged since G2. New at this stage: all files in section 1. `docs/architecture/architecture.md` gains
§31 only; no earlier section is changed.

**Revise after plan feedback #1** (hashes in section 1 refreshed): `stewardState` `not-stewarded` defined in
data-model §3 (six values in step with the OpenAPI and answer key); `changeDigestChoice` made last-write-wins, `version`
dropped from `DigestChoiceView` (DEC-F031-19, ADR-F031-05); threat T-23 (denial of service and cost amplification at the
doors, TS-43); DEC-F031-18 (in-memory outbox, durable store needed before hosted use, F-012 DEC-F012-02); TS-01 stays
first; architecture §31 labelled "awaiting G3". DEC-F031-01 (CR-F031-01) left open with option A as the interim reading;
DEC-F031-02 to -17 and OI-F031-02 to -04 unchanged. `spec.md` not edited.

## 7. Agent self-check

### Checks run in this session

| Check | Result |
|---|---|
| `check_gate.py --feature 031 --gate G2` | PASSED (**Observed**) |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `before_plan` hook (govgates check) | ran, passed (**Observed**); no `after_plan` hook registered |
| Answer-key schema parse (`jq`) | parses (**Observed**) |
| OpenAPI (YAML) parse | **not run** in the revise session either: the parser needs a permission this session did not have. Not reported as passed. TS-01 stays the first task |
| `check_gate.py --hash` on plan.md and the OpenAPI file | ran (**Observed**); the digests equal the hashes in section 1 |
| build, test, lint, type check, security scan | not run (plan stage; no code changed) |
| `prompts/author-self-check.md` plan list | run; findings fixed (below) |

### Rules followed and stop events

- No human-owned file edited; the agent-context update step was skipped (`AGENTS.md`, `CLAUDE.md` are human-owned).
- Synthetic data only; no tenant; nothing set to live.
- Self-check fixes: a wrong hash for F-021's plan in Sources used; §31 sequences aligned with the contract (`view`
  query, refusal codes, digest choice field `day`, no `If-Match` on the choice door); a duplicated DEC number; an invented
  scenario command in quickstart.
- One read-only Explore subagent located code; its findings were checked by direct reads.
- No stop event. INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Run `/speckit.checklist`. Then approve G3 with **DEC-F031-01 decided as option B**, or return the plan if option A is
chosen (only the parts listed in plan "If CR-F031-01 is refused" change).
