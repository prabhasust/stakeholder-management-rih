# G3 pack — 006-access-model — prepared by agent for human review (revision 2, after plan feedback 1)

**Ready for review.** This replaces the first G3 submission. Plan feedback 1 (`specs/006-access-model/review/plan-feedback-1.md`, product owner, also security lead, tech lead and compliance owner under WVR-001) rejected the first pack with four blocking findings. All four, the four open items and the six worth-fixing items are applied. **`spec.md` changed in three sentences** (FR-012, FR-017, FR-031), so its G2 approval is stale by design and is re-approved with this gate. DEC-F006-01 to -18 are confirmed as the feedback says, except where it changes them; DEC-F006-19 to -21 are new proposals.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/006-access-model/spec.md` (**changed**: was `1edfa82b8ac9`) | `96fd3dc3aafdf12fae66aed95a40cd8b7ae32059ed37be4a9b4d0afb722b52d9` |
| `specs/006-access-model/plan.md` | `8fd7005c7514759f4021c5bb26d0b521b31609be69228f2110c841097f274aee` |
| `specs/006-access-model/research.md` | `93753b0f1b9316f6fea252099066dd802bfc77c2448be351d1efb2b29679913b` |
| `specs/006-access-model/data-model.md` | `e993bc7b2b57f300aadb4c25a73f563f81754ad2f602d402e6646b30f699f2cd` |
| `specs/006-access-model/quickstart.md` | `e436ebc654eb175dd02643d0dfe4553b8d6f72b135ae985207836b041ed520ad` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | `fadfadb4d2040377e7e4f36d5766a961fee08dca8ba825f1749fcf86a432ee05` |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml` | `23439761934cbbc7addfc5e690fc94d4952dd62d8532d029afc7ca0a77d0fc7f` |
| `specs/006-access-model/contracts/access-model-port.md` | `5165a2a5eb5da9502a112d1b9efe4fa2e7432d5463a61aea981684ca1b5e99fd` |
| `specs/006-access-model/contracts/access-settings.schema.json` (unchanged) | `cc9986d8ddb6ae23d035bf0b5f0fcba4914ae5998904b058240e58eef7aef7e9` |
| `specs/006-access-model/contracts/access-answer-key.schema.json` (unchanged) | `a70027fff468b48499f53335bc16d1fd0379208a4f8b69b55bca4f611ba08a30` |
| `specs/006-access-model/contracts/role-identifiers.json` (unchanged) | `b13d7adfcd3b2b22633ea462493a75bb2f05b7055fa119f219a87c911ed9bf46` |
| `specs/006-access-model/architecture/ADR-001-access-settings-as-setting-rows.md` (source hash only) | `2289b5c2b08363ac43e30f88156bc9eaec2b91a986d8e7e842c84cdf5faf2544` |
| `specs/006-access-model/architecture/ADR-002-append-only-access-log-table.md` (**revised**) | `8d2291a01a812fb78324894f326cc660506bd09fe36687ab2938435a5ef994cd` |
| `specs/006-access-model/architecture/ADR-003-scope-change-as-one-store-action.md` (source hash only) | `5a2d2fd7898ffa215b6ce63da6b64be42d44e93af2aef95e48a2723f7db1472f` |
| `specs/006-access-model/architecture/ADR-004-one-user-set-from-identity-seed.md` (source hash only) | `dad2e464b62236f739c4662f33ef649505cf9d5aa0af424044e218059bd22dfd` |
| `specs/006-access-model/architecture/ADR-005-one-access-decision-package.md` (source hash only) | `58003de9f392e012f8e0f5a9b1a03fc12c166f1630bc0245e57c9576be83422b` |
| `specs/006-access-model/architecture/ADR-006-held-move-of-a-document.md` (**new**) | `b9c339a4017809dfef218ba8623e78b8f5c3c79e5fd1e7d981a1add2183dac81` |
| `specs/006-access-model/connector-impact.md` | `1e1452ce4f950a724ba8b39e461784351776cd58bf0f9ae732c830cea2fca8dd` |
| `specs/006-access-model/threat-model.md` (D04) | `0ed74a3645786de355bce2e7e90cff3e06fd7817c34b09cca619b3b2476c26d3` |
| `specs/006-access-model/privacy-assessment.md` (D12) | `56321f9411e1847c77ff7effebcd4046574757fad6ce12796d37e6a495da95d5` |
| `specs/006-access-model/ring-fencing-residency.md` (D14) | `444153331090d9b5f6896bcc448d64032c56883fd129a845fedae19a64099b54` |
| `specs/006-access-model/nfr-verification-plan.md` (D05; source hash only) | `2d380069a5131f2c2a3b219fe4e250ed0975517ac1f456c2098a276fc8c69b4d` |
| `specs/006-access-model/test-strategy.md` (D07) | `c70306aed57ec5581f6f63fb0c19ae965cd8df241fb3e3f74ede09fbe142d8d5` |
| `specs/006-access-model/cost-model.md` (D13) | `0a224d34d2db5b6d0e51d8fafcb7bfacecd2c839ac581c5828c7ab9c02fe5d5f` |
| `docs/architecture/architecture.md` (F-006 section, 6 sequences with failure paths, now with the service identity, queue, repair, impact preview and paged export) | `5fca17d0e29a25962e535845231a48a83827db8c5eba6e02185cf1d74e024bf4` |
| `specs/006-access-model/checklists/requirements-quality.md` (50 of 50 ticked) | `7c16c4f7bc9bc46a21eaa25b6f5f966ec3f675a8f8b4c54557546f3e11458ec1` |
| `specs/006-access-model/checklists/open-items.md` | `06d7f5dd1d4aecc90e1af50859e25a53082694fa3b558ed170da86ea826423a9` |
| `specs/006-access-model/checklists/spec-changes.md` (**the three spec sentences**) | `13bc6420110b6ca1ce46e913eee6ce9350162ec7de715b763e89e37910d4a09e` |
| `specs/006-access-model/review/impact.md` | `569ca1b663a3544f4bb14d3b39148bedc445f1a32990dff614fe4fc0bd3b966e` |
| `pipeline/proposed/F-006-layering-rule.md` (for a person to install, DEC-F006-18) | `273d5d573520015f2a7a9267d94c4658f6de8c708bf2c20dc61c3f370d362782` |

Hashes are SHA-256 from `shasum -a 256` in this session (**Observed**). `check_gate.py --hash` was **not run**. The files above were not edited after hashing.

## 2. Plan feedback 1: what was done with each point

| # | Feedback | Where applied | Test |
|---|---|---|---|
| 1 | Hub-wide records: clearance tested for every scope, as F-005 RS-09 `canUserSee`; canaries | data-model §6 and §11 (2 hub-wide canaries); DEC-F006-19 | T-VIS-03, T-CAN-02 |
| 2 | Backend service identity writes every entry, refusals included, create-only; `no_hub_group` refusal logged with receipt `role` | plan "Backend design" step 3; data-model §7 AM-13, §8, §10 RS-15; ADR-002; DEC-F006-20 | T-LOG-10, T-LOG-11 |
| 3 | Repair: only restore the last valid version or map the repair group to `hub_administrator`; `access.repair` entry and event | data-model AM-16; research R-05, R-09; spec FR-031 | T-FC-03, T-FC-04 |
| 4 | Linked entries over 100 ids; export pages by continuation token, 10,000 is the page size | data-model §8; contract `exportAccessReport`; DEC-F006-07, -15 | T-LOG-14, T-EXP-02 |
| 5 | AM-08 refuses a change that leaves no administrator mapping | spec FR-012; `spec-changes.md`; data-model AM-08 | T-SET-07 |
| 6 | `GET /api/v1/access/settings` administrator-only; browser never receives mapping rows | data-model §3; contract | T-SET-06 |
| 7 | Hidden-field or ring-fenced change that widens the administrator's own access refused (AM-09) | data-model AM-09; spec FR-031 | T-SET-08 |
| 8 | Documents of a moved record: named residual risk, owner F-007, next replanning | threat-model §5 | n/a (residual) |
| 9 | Impact preview: count-only queries, totals only, user totals from seeded users in simulated mode, `null` in production, directory never called | research R-12; contract `ImpactCounts`; DEC-F006-12; RS-17 | T-IMP-01, T-IMP-02 |
| 10 | `recordTable` and `recordIds` validated; otherwise `invalid:<length>`; same receipt | data-model AM-15; contract patterns | T-RCP-03 |
| 11 | Threat rows and tests for the export and log-write load; log-write failure fails closed for sensitive or restricted reads, a bounded queue for general reads, a full queue fails closed | threat-model S-28, S-29; data-model AM-14; spec FR-017 | T-EXP-01 to -03, T-LOG-12, T-LOG-13 |
| 12 | Merge order with F-010 | plan "Cross-feature dependencies" and section 4 below | n/a |
| 13 | F-007 held moves: `IncompleteMove` against the Document, status "moving" | data-model §13; ADR-006; DEC-F006-21; contract `documentsHeld` | T-SCH-06 |
| 14 | P7 (partly) and P12 (not applicable) accepted as stated; DEC-F006-01 to -18 confirmed except where items 1 to 12 change them; layering rule to `pipeline/proposed/` | plan Constitution Check and decisions table; `pipeline/proposed/F-006-layering-rule.md` | n/a |

The 14 checklist items that were open are ticked, each with the decision it rests on (`checklists/requirements-quality.md`; `open-items.md`).

## 3. Reviewer notes (where the agent chose a reading or disagrees; the reviewer decides)

1. **Spec sentences (FR-017 and the repair exception in FR-031).** Only item 5 names a spec line. The queue exception (item 11) and the repair exception (item 3) would conflict with FR-017 and FR-031 as G2 approved them, and the spec outranks the plan, so a sentence for each was added and listed in `spec-changes.md`. If you would rather keep them plan-only, remove them and the conflict becomes a G02 stop.
2. **Seven checklist items rest on item 14 only** (CHK003, CHK027, CHK028, CHK029, CHK030, CHK036, CHK037). The feedback gives no separate answer, so the recommendation in `open-items.md` was taken for each. Please confirm item 14 was meant to cover them.
3. **Hub-wide clearance reading (DEC-F006-19).** F-005 gives a user one clearance; F-006 has one per team scope. The plan uses the user's highest per-scope clearance for a hub-wide record, and `general` for a role holder with no team scope, so the administrator, reviewer and support roles can still read `general` reference rows. Confirm or change.
4. **Service identity for the impact counts (DEC-F006-12, -20).** A count as the administrator would be over zero rows (the administrator holds no business right), so the count-only query runs as the backend service identity. This extends the identity's use beyond the log create that item 2 decided. It stays count-only and is tested (T-LOG-11).
5. **Held-move field names (DEC-F006-21).** F-007's spec is not on this branch, so its OI-06 text was not read. The `IncompleteMove` fields are this plan's; F-007's plan confirms them. While a Document is `moving` it is visible only to users who can see both scopes (a narrowing; F-007 owns final placement).
6. **Queued entries are lost on a restart** (at most 50, general reads only). Added to threat-model §5 as a residual risk for the security lead.
7. **Item 2 "role no_role".** Read as: receipt `role`, internal reason `no_role` (reasons are never written, R-13). The test checks the receipt.

## 4. Merge order with F-010 (item 12)

F-010 is ahead of F-006. It creates the setting `identity.hubGroupRoles` and `services/bff/src/auth/hub-roles.ts`, keyed by the F-006 role identifiers with `groupId` and `roles`. **If F-006 builds first, it creates exactly that shape** (`[{ groupId, roles }]`, data-model §5; `rolesHeldBy`, port §2) **and that file name, so the merge has nothing to reconcile.** A difference in a merged F-010 file is a stop for the tech lead, not an edit by F-006. Owner: tech lead; gate: before G5.

## 5. Summary in five lines

1. Access is decided by one pure package, `packages/access-model/`, used by the BFF and the background service, on the token's groups and seven settings rows. Clearance is tested on every scope, hub-wide included.
2. The access log is an append-only table written by the backend service identity (create only), so every refusal is logged, a user with no role included. Entries over 100 ids are linked so every id is held; the access report export pages (10,000 a page) and each page is logged.
3. A repair of unreadable settings can only restore the last valid version or map the repair group to the administrator role; it raises `access.repair`. No change may remove the last administrator mapping, and the administrator cannot widen their own access through another role.
4. A scope change moves the record, its children and links, and holds an `IncompleteMove` for each linked Document, in one transaction.
5. One seeded user set from `sys-001`, pack 2.3.0, answer key with access expectations, two hub-wide canaries added; F-012's administrator checks use the real rule.

## 6. Trace coverage

- FR-001 to FR-038, NFR-001, NFR-002 and SC-001 to SC-019 are each mapped to a design element and a named test (plan.md "Requirement-to-design map"; test-strategy.md §2 and §3). **Inferred** from reading the files.
- Partial by design, as the spec's coverage table says: real access evidence comes only from sandbox, which needs the Dataverse solution feature (DEC-F005-02 / DEC-F006-17). P7 is accepted as a stated condition (item 14).
- `check_traceability.py` was **not run**. `tasks.md` does not exist yet; GTE-SPEC-02 is checked at G4.

## 7. Review results and checks

- No E-review of this revision has been run (E02, E03, E04, E07, E12, E13, E14, E09). The earlier independent review is `specs/006-access-model/reviews/plan-review.md` (first submission). E13 (access control) and E04 (security) matter most.
- Threat model: **35 security threats and 9 privacy threats**, each with a control and a test with a pass and fail criterion. Residuals for the security lead (threat-model §5): simulated-only evidence; stale token; directly written log content (narrowed); documents of a moved record (owner F-007); queued entries lost on restart; timing differences.
- **Not run in this session** (**Observed** that nothing was run beyond reading, editing and `shasum`): YAML and JSON parse of the contract files, Spectral lint, `check_gate.py`, `check_traceability.py`, `check_residency.py`, `check_graph_scopes.py`, build, test, lint, type check, security scan. This is a plan stage: no code was written, so build, test and lint have nothing to run. Run the contract parse and lint before approving; two spots to look at first are the nullable `type: [integer, 'null']` in `ImpactCounts` and the `/{entitySet}/$count` path in the overlay.
- Residency: no new region, service or model. The new service identity is a managed identity inside the same Australian store; no Graph scope added.

## 8. Assumptions and open questions (owner and gate in plan.md "Decisions and waivers")

| # | Item | Owner | By |
|---|---|---|---|
| 1 | DEC-F006-10: `identity.repairAdministratorGroupId`, and the app registration that emits only assigned groups, are change requests on F-004's merged contract | Security lead, architect | G3 |
| 2 | DEC-F006-19: hub-wide clearance reading | Product owner | G3 |
| 3 | DEC-F006-20: backend service identity (a Dataverse application user, built by the DEC-F005-02 feature); licence-register line to be confirmed by the cost owner | Security lead, architect, cost owner | G3; before first sandbox run |
| 4 | DEC-F006-21: `srih_incompletemove` (a schema change; ADR-006) and its field names with F-007 | Tech lead | G3; F-007 G3 |
| 5 | DEC-F006-04: the bound action's vendor shape, to be confirmed before the first sandbox run | Architect | Before sandbox |
| 6 | DEC-F006-17: the real Dataverse solution; until it exists all access evidence is simulated | Product owner | Next replanning |
| 7 | DEC-F006-18: the layering rule, text in `pipeline/proposed/F-006-layering-rule.md` | Tech lead (a person installs it) | Before implement |
| 8 | Retention of the log and of exported reports (A-07) | Compliance owner | Before G7 |
| 9 | F-007 residual risk (documents of a moved record) added to the next replanning | Product owner | Next replanning |
| 10 | CHK003: the tech lead checks SYN §5.3 for the 45 before G4 | Tech lead | G4 |

## 9. Changes since last approval

G2 approved `spec.md` at `1edfa82b8ac9`. It is now `96fd3dc3aafd` (three sentences, `checklists/spec-changes.md`). Changes to other features' files: none made. Each is a delta or a change request (connector-impact.md; plan "Cross-feature dependencies"; `review/impact.md`). Human-owned files were not edited. Nothing was committed or pushed.

Waiting for human decision on G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/006-access-model/review/plan-feedback-1.md` | 2026-12-03 | `54e980eac309` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `specs/006-access-model/spec.md` | G2-approved; 3 sentences added after plan feedback 1 | `96fd3dc3aafd` |
| `governance/approvals/006-access-model/G2.yaml` | 2026-12-03 | `292454e2105e` |
