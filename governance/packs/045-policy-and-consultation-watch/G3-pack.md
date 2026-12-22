# G3 pack — 045-policy-and-consultation-watch — prepared by agent for human review

**Needs input.** Second G3 submission (after plan feedback 1, rejected by the coordinator under DLG-001). The spec
itself says the plan gate does not pass until three things are done by people. The coordinator has raised them with the
product owner; they are not decided here:

1. **OI-F045-SVC**: the product owner records the **final text** in `architecture/change-requests.md` in Catalogue
   SYS-006 `acts_as`, as written (it now includes the store's change history for the job's watch-item writes and the
   operational-log-only refusal of an unapproved source). Until then the job refuses to register (fail closed).
2. **P-03**: the compliance owner answers §6 of `privacy-assessment.md` (REG-004, data classes, the P-01 rejection effect).
3. **DEC-F045-03**: the security lead confirms how "with that user's own access" is met for the receipt read. CON-16
   accepts only its own service identity (see section 5).

Also open: **OI-02** (due "before this feature's plan"; the plan relies on F-037's decision as built, not on the texts),
and the contract parse and lint (section 7).

## 1. What you are approving

All paths are under `specs/045-policy-and-consultation-watch/` unless they start with `docs/`.

| File | SHA-256 |
|---|---|
| `spec.md` (unchanged, G2) | `1daa23bb656d29e67f4e5e2fdf9c9e1f35409f3124908a1842522c79b608937d` |
| `plan.md` | `b7f84ba005590c2dba8a38bbed7770fa00dca646706b29744111360ce7433491` |
| `research.md` | `5596153adb5bdc1bcd3d0bbdd711946f8ca935a96bf45f9fb572517654895901` |
| `data-model.md` | `71eeeff73faa1ae19ede06e34ad41f9248111e129ac49be5077449ea9ff0f058` |
| `quickstart.md` | `38275540689548b10238a1d47ef2973ceb7579ba4c0692c312a7d855931f01c9` |
| `contracts/policy-watch-bff.openapi.yaml` | `da1854f2e64c0cb74e61af2cdff7c4c517cdfb6c56e6b04682875efec3ac6fc0` |
| `contracts/policy-watch-ports.md` | `62ba9cb1853008150e938e9b5f00642b9d0fe3d7b64bd94a085062d38d7f0a84` |
| `contracts/record-store-f045-delta.md` | `5bf54a97d64cc5b6b2d407087be011f22c5ec3d9ad7fc249590944ef6acfd7d7` |
| `contracts/policy-watch-answer-key.schema.json` | `9ad3f86f28e70fb488051c61a1de8de23b2766134e1f24cc955fb12c190c025d` |
| `contracts/policy-watch-ui.md` | `53dddb56e46ce5d6377f9d5f32c857a492d6dc3be9d730867f50bfadb89e2fa8` |
| `architecture/ADR-F045-01-watch-read-as-a-listed-least-permission-job.md` | `13ac9ff9e3c8dbc281925415c87a988dabbf8e607b2dbd2ce0bd9cfc9918c1d9` |
| `architecture/ADR-F045-02-suggestions-worked-out-per-viewer.md` | `4323e17fb04caad2a59e576d7a5e880069d76004bcf39ed9b031ee103968a107` |
| `architecture/ADR-F045-03-receipt-read-decided-as-the-viewer.md` | `22abccdacd2e4efdc4351dbfdc1c93687267eff3b314118d9b844391e9ec2241` |
| `architecture/ADR-F045-04-engine-run-grants-reach-the-watch-read-in-process.md` | `8390ba9c340cc8544529a8b7af9a6079e184506f312c4a935c11abe93539b3f8` |
| `architecture/ADR-F045-05-five-tables-and-reuse-of-the-person-link.md` | `a3f5033c9385a876a75259ca16c2093fe51e002eb16b027b4d4eed680a407317` |
| `architecture/change-requests.md` | `587f5d646244ca4c8f58dbba36e5898f08f57a222c8727c6e7da661d59dd8942` |
| `threat-model.md` (D04) | `63cf83cdb38d44efb4151754146ea8683feba2ef44129b2b6405ebd8e99af7ee` |
| `privacy-assessment.md` (D12) | `42dee864874b00de16e44ce85c335512888913a2a1392a8884dd7a9448cf0c60` |
| `ring-fencing-residency.md` (D14) | `7cce375550ad252721955f30f40142a31029fc60335cd8388fda10dfac3d20dc` |
| `nfr-verification-plan.md` (D05) | `3a8a491ad4bc587f0dbb2d9d6d2a2025c80b20607b8a1b3613a016552cea8588` |
| `test-strategy.md` (D07) | `a2716db32f3fbd1d9a1c6aead25ed0d57b79dcfe2aa6eb7d74d3560edcfe7dc8` |
| `cost-model.md` (D13) | `89e5173fde4efd8026b41edd90d72e01ca07528bb971ac3dbcb3ba56c31f1144` |
| `checklists/spec-changes.md` | `37beea211ca2dd4acd79251c2e474e325aa848e37c8868ad7299ad636ed5b90a` |
| `docs/architecture/architecture.md` (§32 added; before `37f203143d53`) | `e3560779760f804bb53f758f6d3b0de813c8d675da76606d8ed7331343ca67a9` |

Hashes from `sha256sum` (**Observed**, after the plan-feedback-1 edits). Files not listed as changed in section 6 keep
their earlier hashes. The earlier `check_gate.py --hash` run was on the first submission's files and was **not repeated**
for these hashes. D11 connector specifications: none new. CON-15 and CON-16 are used
unchanged from F-037 (`connectors/public-sources/SPEC.md`), and CON-08 changes are in `contracts/record-store-f045-delta.md`.

## 2. Summary in five lines

1. A no-user F-012 job reads policy items and open consultations through CON-15. It stores them as watch items under
   a new persona that may touch only two tables. It never calls CON-16, never reads people, issues, links or receipts,
   and writes no access-log entry or other hub record: an unapproved source is logged only in its operational log.
2. Seven BFF doors and five screens (W1 to W5). Suggestions are worked out for each viewer on every read and never
   stored; one decision per pair is enforced by a unique key in the store.
3. Receipts are read through CON-16 only after the viewer's sight of the consultation is decided. A fresh status is
   stored only by the item page, only for an S&E Lead or Data Steward, and at most 10 CON-16 calls are made per list
   request (the list never stores).
4. Five new record-store tables. Person links reuse `srih_link`, and removing a link archives it. Five F-034 settings,
   including the approved source list, which allows only the two mocks.
5. Every FR-022 case is added to the pack from templates (no AI), with answer-key entries written first. Twelve
   additive change requests go to merged features. No package, Graph scope, region or charge is added.

## 3. Trace coverage

FR-001 to FR-022, NFR-001 to NFR-003 and SC-001 to SC-008 each map to a design element and at least one named test
(`plan.md` "Requirement-to-design map", `test-strategy.md`). Missing: none. SC-008 is a usability walk-through (a
Proposal), not an automated test.

## 4. Review results

No independent review has run on this plan yet. A builder does not arrange its own review, so the coordinator arranges
E02/E03, E04, E06, E12, E13 and E14. E09 (AI) is not triggered, because there is no AI behaviour.

## 5. Assumptions and open questions

| # | Item | Owner | By |
|---|---|---|---|
| 1 | **OI-F045-SVC** (Needs input): record the final text of `architecture/change-requests.md` in Catalogue SYS-006 `acts_as`, as written | Product owner (with the Catalogue owner; security lead) | Before G3 passes |
| 2 | **P-03**: answers to `privacy-assessment.md` §6 (REG-004 / DC-09, DEC-F045-18 data classes, P-01) | Compliance owner | Before G3 passes |
| 3 | **DEC-F045-03**: the receipt read decides sight as the user, then calls CON-16 as its Catalogue-listed service identity, sending only the receipt id. **Observed**: the portal mock refuses every persona except `MOCK-PORTAL-SERVICE-PERSONA` (PP-01). Accept this reading of FR-010, or ask for a change request to F-037 and the Catalogue | Security lead | G3 |
| 4 | **OI-02**: SYS-023 `purpose`, the SIM §3.2 CON-16 row and the F-045 brief still say CON-16 reads consultations | Catalogue owner; product owner | Was due before this plan |
| 5 | OI-04: receipt status class in SYS-023 `data_classes` | Catalogue owner; compliance owner | G3 (compliance point) |
| 6 | Product decisions DEC-F045-04 (store a status only for a Q4 viewer), -05 (P-01 rejection hides the pair for everyone), -06 (settings; interval 1 to 7 days), -07 (at most 10 CON-16 calls per list request, whatever the rows), -08 (receipt id shown to Q4 users only), -13 (at most 50 + 50 suggestions), -15 (first read 365 days back), -19 (navigation item) | Product owner | G3 |
| 6a | **Decided by the coordinator under DLG-001** (restrictive choices): DEC-F045-09 (target suggested only when its scope equals the item's exactly), DEC-F045-21 (the no-user job writes only watch items and its read position; unapproved source logged only in the job's operational log). **Proposed, restrictive, for the approver**: DEC-F045-22 (the list never stores; the item page stores for Q4 only, on a changed status or a stored time at least 5 minutes old, the 5 minutes being the agent's Proposal; a failed log write stores nothing), DEC-F045-23 (link written before decision; a failure between is completed by the next accept), DEC-F045-24 (one credential per receipt in the started system; extra tries over engine runs in showcase runs only, own budget) | Product owner; security lead; architect | G3 |
| 7 | Architecture decisions DEC-F045-02, -10, -11 (answers DEC-F037-20), -14, -17; ADR-F045-01 to 05; CR-F045-01 to 12 | Architect; security lead | G3 |
| 8 | DEC-F045-12 (pack version at rebase), DEC-F045-20 (RS numbers) | Tech lead | Before implement |
| 9 | P-02 glossary terms; OI-F045-SRC (real sources); OI-01 (tracker) | Glossary owner; client; product owner | As listed |

**Assumption** A-P1: the first read looks back 365 days (research R-06).

## 6. Changes since last approval

Second G3 submission. The spec is unchanged since G2 (`checklists/spec-changes.md`). No human-owned file was edited.
Applied from `review/plan-feedback-1.md` (impact in `review/impact.md`):

- **Ruling 1 (blocking)**: the job's refusal of an unapproved source is logged only in its operational log (CF-11, no
  payload) and writes no hub row; the store's change history is part of writing watch items. Fixed in
  `policy-watch-ports.md` §1, architecture §32.3 and §32.4 S1, `test-strategy.md` T-SRC-01, `plan.md` P6, `data-model.md`
  §7, `threat-model.md` E1a, and the OI-F045-SVC text (final, as the ruling gives it).
- **Ruling 2**: one spelling `receiptConsultationTitle`; "five setting keys"; receipt cap on CON-16 calls (≤ 10 per list
  request) in the contract, DEC-F045-07, the NFR plan and T-RCP-08; store budgets re-counted (list 10, item 9 or 11,
  decide 13) and T-SPEED-02 updated; list never stores, item page stores for Q4 only with a failure rule (contract,
  S2, S3, threat T5, T-RCP-09 to T-RCP-11); accept writes the link first (T-SUG-10); one credential per receipt in the
  started system (ADR-F045-04, ports §3, T-SPEED-04); threat D3 and T-SPEED-05; DEC-F045-09 decided.
- **DEC-F045-16**: tried again; Spectral is not installed and the parse commands were refused for approval, so the parse
  and lint **still did not run** (listed for a person, section 7).
- **Reviewer note (agent)**: the 5-minute rule in DEC-F045-22 is the agent's Proposal for the "replay or prefetch"
  control; the ruling asked for a threat row and a test, not a number. The lost-race rule in DEC-F045-23 (archive the
  link just made when another user's rejection wins) is also the agent's Proposal.

## 7. Agent self-check

**Rules followed**: A1, A4, A6; the plan list in `prompts/author-self-check.md`; `prompts/plan-context.md`
(cross-feature section, shared modules named, system view updated).

**Skipped step**: none. No agent context file was asked for.

| Check | Result |
|---|---|
| `check_gate.py --gate G2` | PASSED (**Observed**) |
| `check_gate.py --baseline` | PASSED (**Observed**) |
| `check_residency.py` | PASSED: 0 region problems; 12 unrecorded locations, none of them SYS-006, SYS-013 or SYS-023 (**Observed**) |
| `check_graph_scopes.py` | PASSED, 0 problems (**Observed**) |
| `check_registers.py` | **NOT RUN**: the script failed to start (`ModuleNotFoundError: No module named 'jsonschema'`) |
| OpenAPI parse and schema compile | **NOT RUN** (retried in the feedback round): `node -e` and `npx redocly lint` needed an approval this session does not have. T-CTR-01 runs it first at implement (DEC-F045-16). New property `statusNote` carries `x-data-class` by inspection (**Inferred**) |
| Spectral lint | **NOT RUN** (not installed). Command: `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/045-policy-and-consultation-watch/contracts/policy-watch-bff.openapi.yaml --ruleset .spectral.yaml` |
| Build, lint, type check, tests | Not run: planning stage, no product code changed |

**Stop events**: none. **INJECTION-SUSPECT**: none.

## 8. Recommendation (the agent's, not a decision)

Do not approve yet. Close OI-F045-SVC, get the compliance owner's §6 answers (P-03) and the security lead's answer on
DEC-F045-03, and run the contract parse and lint. Then approve G3, recording a date for OI-02 if it is still open.

Waiting for human decision on G3.
