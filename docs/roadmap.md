# Product roadmap

**Source (current task):** Wave names, goals, feature IDs and titles are from the current request; each one-line outcome restates the supplied title without adding scope.

## Wave W1: Foundation (Release F)
**Goal (Source: current task):** A running skeleton with sign-in, the access model, the record and document stores, and the connector and mock frameworks.

### Foundation
- [x] F-001 Repository skeleton and delivery pipeline: Establish the repository skeleton and delivery pipeline. Deliberately leaves runnable placeholders and the installed delivery workflow/branch protection for later hand-off.
- [ ] Install and verify the delivery pipeline and branch protection (proposed): Apply the proposed CI workflow and required checks, then verify the branch rule as a person.
- [x] F-002 Connector framework and mock framework: Provide the shared connector and mock frameworks. Deliberately leaves backend-specific connectors and mocks, live or sandbox certification, and a shared Australian mock host out of scope.
- [x] F-003 Synthetic data pack and seed loader: Provide the synthetic data pack and seed loader. Deliberately leaves the Local pack scale, office-holder screening, the ACMA phone-range decision and the client showcase reviewer for later work.
- [ ] Complete deferred Local pack scale and checks (proposed): Add the 10-organisation, 40-person, 150-interaction Local pack, source-volume reconciliation and real office-holder screening. (review: F-048 delivered the scale, reconciliation and screening against a test list; only real-list screening remains, see the F-048 items below.)
- [x] F-048 Local data pack at full size and name screening: Full-size Local pack (10 organisations, 40 people, 150 interactions, 24 seeds), `npm run reconcile`, and name screening against an invented test list. Deliberately leaves out the Pilot pack, real office-holder list screening and the client-showcase clearance (pack is marked "screened against a test list only"). Quickstart steps 2 and 3, the CPU count (T086, T087, T078) and gitleaks were not run; no independent review yet.
- [ ] Run F-048 checks left for a person (proposed): Run quickstart steps 2 and 3 as typed, record the CPU count and run gitleaks, then tick T078, T086 and T087.
- [ ] Fix F-048 contract defects (proposed): G3 change request for the `required-values.schema.json` `oneOf` that no whole number can pass, and decide whether `interactionType` stays in `pack.json` (contract) or F-003's isolation rule wins (rename the field).
- [ ] Add F-048 terms to the glossary (proposed): Add the DEC-11 terms to the human-owned `governance/harness/glossary.yaml` (OPEN-01).
- [ ] Correct the SYS-009 agreed answer (proposed): The last answer ("38 ACT Government meetings and the 11 named attendees…") is F-003 text and is untrue of the new pack.
- [ ] Seed loader version check and persona filter (proposed): A mock refuses a seed of another pack version (SYN-SEED-04); apply `permittedViewers` for IT-109, which the F-002 filter cannot do.
- [ ] Record synthetic-backend processing locations (proposed): Resolve the 12 SYS catalogue processing locations in the human-owned integration catalogue and rerun strict residency evidence.
- [ ] Person-run sandbox parity and live-certification evidence (proposed): Rerun the connector and mock contract, fault and mode-equivalence cases in sandbox; live remains unavailable until later D11 certification and approval.
- [ ] Shared Australian mock-host decision (proposed): Approve residency and provision the shared host only after F-002's local suite is complete.

### Features
- [x] F-004 Sign-in with Entra ID: Sign-in, backend token checks, identity mock, CON-01 directory connector and a generated identity seed (pack 2.1.0, 70 accounts). Simulated mode only: deliberately leaves out sandbox runs (IT-01), hosted links (F-011), roles and scopes (F-006), joiner/mover/leaver (F-009) and privileged access (F-008). Not run: gitleaks, a separate security scan, literal `npm run start:local` without the test seed, the CI-runner start time (SC-006), the reading-level review (NFR-001). `nameScreening.status` stays `not_screened`. (Replaced F-012's mock-token caller verifier and test hub-user list; the job-control interface still needs a verifier that reports its kind.)
- [ ] Run F-004 checks left for a person (proposed): Run gitleaks, CI-runner start time (SC-006), the sandbox run sheet (`sandbox-run-sheet.md`, IT-01) and the reading-level review of the sign-in messages; install `pipeline/proposed/ci-f004-additions.yml` (H7).
- [ ] F-004 human-owned file changes (proposed): Add the rule that only `apps/web/src/shared/direct/` imports `@azure/msal-*` to `.dependency-cruiser.cjs`; teach `check_graph_scopes.py` the client-credentials `.default` form; add CORS and the MSAL token fields to the identity mock contract and spec; re-approve F-048's `local-pack.schema.json` (new `directory` kind) with F-048's owner.
- [ ] Decide directory name screening and SYS-001 residency (proposed): Either accept `not_screened` or screen the directory's name pairs, then regenerate as GEN-003 with a new review record; record SYS-001's processing location (H6) in the integration catalogue.
- [ ] Add F-004 terms to the glossary (proposed): Add the glossary terms the F-004 names use to the human-owned `governance/harness/glossary.yaml` (P-04).
- [ ] Settle the CON-01 Graph permission (proposed): Client approval of `Directory.Read.All`, and the narrower `User.Read.All` plus `GroupMember.Read.All` put to the security lead before any client deployment (FR-012, ADR-003, DG-02); carried to F-036.
- [x] F-005 Record store connector and data model: Record store connector (CON-08, SYS-006), records mock, canonical model of 25 tables, pack 2.2.0 seed (82 hub-record items). Simulated mode only: deliberately leaves out sandbox runs, the real Dataverse solution (S-16), the request limit and P-RATE-01 (no catalogue value), NFR-DAT-05 disposal rules, and Spectral on the contract (T091). Not run: `npm ci`, a long-running `start:local`, gitleaks; seven vendor facts and the 204 `ETag` stay [Confirm].
- [ ] Real Dataverse solution for the record store (proposed): Tables, columns, security roles, owning teams, column security and the plug-in for RS-01 to RS-05, RS-07 and RS-13; place it before the first sandbox run (DEC-F005-02, S-16; `review/replanning-items.md` #1). (review: F-006 adds its security roles, column security profiles, `srih_accesslogentry`, `srih_incompletemove` and the bound action; all access evidence stays simulated until then, DEC-F006-17.)
- [ ] Carrier for find, correct and export a person's records (proposed): Name a later MVP feature for NFR-PRV-05 and DC-10 (DEC-F005-12; replanning item #2).
- [ ] Run F-005 checks left for a person (proposed): Check the seven [Confirm] vendor facts and the `ETag` on a 204, run sandbox suite T-PAR-01 and the access, column-security, retention and encryption checks, run Spectral on the contract (needs an ADR for the dependency), gitleaks and `npm ci`.
- [ ] Add F-005 terms to the glossary (proposed): Add the terms its names use to the human-owned `governance/harness/glossary.yaml`; fix the "relationship comment" wording in FR-024 (analysis T1).
- [x] F-006 Access model: One pure access rule (`packages/access-model`) used by every BFF door and the background service, from token groups and seven setting rows (fail closed); hidden fields, settings changes with the mapping repair, append-only "who saw what" log, reviewer export, impact route, F-008 security events; pack 2.4.0 with one seeded user set. Simulated mode only: deliberately leaves the scope and sensitivity change with its cascade, the restore of the last valid settings, the answer-key impact totals and the mock's RS ids to F-049 (CR-F006-04; those routes refuse 403 until then), and sandbox runs (T107). Not run: security scan (carried to G7). Traceability still fails on SIM-MCK-17 (F-049), BRU-003 (P-02) and FS-ACC-06 (F-019).
- [ ] F-049 Access settings restore, scope change and impact (proposed; accepted by the product owner at F-006's pr gate, CR-F006-04; a person adds it to `features.yml`): FR-012 impact totals in the answer key, FR-013 and FR-014 scope change and cascade (with F-007's move, the `IncompleteMove` retry and derived `moveStatus`, the alert at 15 minutes and the lower-sensitivity justification), FR-026 and SIM-MCK-17 (mock rules take the next free ids, CR-F006-02), FR-031 restore from a new hub table with an ADR (CR-F006-01), FR-032; F-006 pr-gate decisions 6, 7, 9 to 11, 16 to 19, 21 and 22 start from the agent's proposal. Build before the first sandbox run; documents of a moved record stay in place until then (F-006 CHK035 residual risk).
- [ ] Run F-006 checks left for a person (proposed): The T107 sandbox hand-off (access suites, `check:access-platform --mode sandbox` for SC-019, service-identity rights, column security through the Web API, record owner = owning team), the security scan at G7, and installing the layering rule in `pipeline/proposed/F-006-layering-rule.md` into `.dependency-cruiser.cjs` (DEC-F006-18).
- [ ] Decide F-006 open items (proposed): The record-owner rule for `hub-wide` and `network-and-retail-facing` records (N1; 23 records not covered by the platform match); the door value `backend-for-frontend` against F-008's `bff`; the defaults still "assumed - pending review" (Q1 to Q9, P-06a, P-06b, A-09); whether F-010's `hub-roles.ts` and F-006's `rolesOfGroups` become one mapping rule; add F-006's terms (receipt, held move, access log entry, column profile, ring-fenced scope) to the human-owned glossary (analysis L3).
- [ ] Decide-before-replay in the background service (proposed, owner F-012): `services/background/src/api/routes.ts` gives a kept reply to a repeated Idempotency-Key without deciding access again, the defect F-006 fixed in its own routes (FR-008, FR-015, P7). (review: `features.yml` now gives this fix to F-049 (W2), with the door value `bff` and one group-to-role mapping, F-010's `hub-roles.ts` (R-F-006 decisions).)
- [x] F-007 Document store connector: CON-05 document store connector (SYS-004), documents mock, BFF documents gateway, folder layout setting, four document doors in `npm run probe`, pack 2.4.0. Simulated mode only: deliberately leaves out sandbox runs, a screen and saving the Document record (F-018, F-024), the move cascade and storing a held `IncompleteMove` (F-006), and headroom against a real request limit (F-036). Not run: security scan and gitleaks; Spectral on the three contract files moved to G7. T100 (intermittent T-SET-03, cause not found) left unticked. (Widened F-008's and F-048's label drive-id patterns (CR-F007-02) and raised F-005's contract to 1.2.0 (CR-F007-01); `features.yml` still lacks F-008 in its `depends_on`, see the item below.)
- [ ] Run F-007 checks left for a person (proposed): Per `sandbox-handoff.md`: sandbox parity (T-PAR-01), the [Confirm] vendor facts (including the DS-10 remove right and the library columns for list item fields), OI-F007-RB (recycle bin after a move's delete), the real Microsoft 365 audit feed for documents, encryption at rest, Spectral on the three contract files (G7) and gitleaks; decide whether the T100 evidence (16 of 16 passing runs) closes it.
- [ ] F-007 permission register entries (proposed, security lead; human-owned file): DEC-F007-03 widens delegated `Files.ReadWrite.All` `used_by` to CON-05; DEC-F007-04 adds application `Sites.Selected` (write, hub site only) for folder set-up, after which `sitesSelectedApproved` may be set (OI-02); confirm which delegated permission updating list item fields needs; accept or control residual risk I-05 (a staged copy in `_srih-move` visible by browsing SharePoint directly).
- [ ] Label justification when a move lowers sensitivity (proposed): F-008's labels mock refuses a lower label without a justification, so such a move ends `moved_label_not_applied` or held (OQ-F007-LOWER); recommended: F-006's cascade supplies the justification. Product owner with F-006 and F-008 owners, before the first sandbox run. (review: F-006 moved the cascade to F-049; decide there.)
- [ ] F-008 label mapping version (proposed): F-008's `sensitivityLabelMapping` has no `version` field (F-007 FR-037 uses the settings file hash instead), and its `SPEC.md` names an `applyDocumentLabels` that does not exist; ask F-008's owner (F-007 replanning item 5).
- [ ] F-007 document and contract follow-ups (proposed): At the next plan change update `mock-specification.md` (`lateReply`), `test-strategy.md` (T-MCK-09 note), `connector-specification.md` (§5 fields-and-label failure, §6 move-step jitter) and decide the four ADRs left `proposed`; decide whether the document doors join F-043's probe report (a change request on F-043's contract) or keep their own file; `tests/e2e/global-setup.ts` uses fixed mock ports, so the e2e run must run alone.
- [ ] Intermittent tests seen during F-007 (proposed): F-010's `use-shell-session` focus test (owner F-010) and `tests/infra/hosting-template-*` and `proxy-log` time-outs under full-suite load; also check the "12 Evoenergy accounts" generator message against the no-real-names rule.
- [x] F-008 Audit, labels, security monitoring and privileged access: Audit, labels, security monitoring and privileged access (124 of 124 tasks ticked; CON-12, CON-13, CON-14 and their mocks; Dataverse adapters over CON-08). Simulated mode only: deliberately leaves out label changes on documents (F-007) and on upload (F-024), "who saw what" logging (F-006), records retention and disposal, sandbox runs, and the Spectral contract lint (T111). FS-ACC-03 has no carrier. T098, T099, T102, T110 and T112 (start-local mounting the mocks) were not built. (Replaced F-012's audit log, elevation and CON-13 doubles.)
- [ ] Carrier for FS-ACC-03 (proposed): Name a feature for FS-ACC-03, which is only in F-008's "Terms used" and is not claimed as covered; add it to the next spec revision. (review: F-006's spec claims FS-ACC-03 as covered (FR-008, FR-037); only the sandbox business-unit check (FS O12) remains.)
- [ ] Records retention, legal hold and disposal feature (proposed): Carries NFR-DAT-04 and NFR-DAT-05 (F-008 D-Q5); no feature holds them yet.
- [ ] F-006 additions from F-008 (proposed): Add restricted-read, export and change logging (FS-ACC-08, NFR-RF-05); send `adminRole=` on `record.read` and `door=…;requestId=…` on every `access.denied`; add F-008's surfaces to the ring-fencing test pack (elevation read, access report, end-early route, elevation check answer, document labels); store F-007's held `IncompleteMove` and show the record as "moving" until it completes (F-007 OI-06; already in F-006's plan feedback, recorded here so it is not lost). (review: F-006 built the logging, `adminRole=`, `door=` and `requestId=` (decision D3); the held `IncompleteMove` and "moving" status moved to F-049.)
- [ ] F-009 and F-043 event key change (proposed): Both read the audit event detail key `refusal`, not `reason` (CR-F008-05); F-009 also enforces the elevation check answer (`scopes`, `levels`). (Also review F-009, F-043.) (review: F-009 part done, Observed in code: its events write `refusal=`, and its support step applies the check's scopes and levels; only F-043 remains.)
- [ ] Wire start-local to mount the mocks (proposed): `scripts/start-local.ts` mounts none of them, so F-008's `sys-010` mock registration and the three-mock start test (T098, T099, T102, T110, T112) wait; assign to a feature. (review: Inferred from code at W1 replanning: `scripts/start-local.ts` now starts F-043's `mocks/scenario-engine/local-environment.ts`, which mounts `sys-010`, `sys-011` and `sys-012`, and `tasks.md` ticks T098, T099, T102, T110 and T112; only F-008's `handoff.md` is stale. The start test still needs the SYS-001 identity review (FR-033) to pass in full.)
- [ ] Run F-008 checks left for a person (proposed): Install Spectral (OD-4) and run the contract lint (T111); apply `infra/dataverse/proposed/srih-security-tables.md` with the alternate keys (`requestId`, `stepId`, `eventKey`, `feed`); place `security-settings.simulation.json` under `environments/`; add a pipeline secret scan; run UAT-014 and sandbox checks (`sandbox-handoff.md`).
- [ ] Decide F-008 baseline and client items (proposed): Baseline change for refused approval attempts (CR-F008-04, P-16; SIM 5.3 has none); client to confirm its tool reports approver groups (P-10); decide the production wiring of `callContext` for CON-08 at the code gate; tell F-034 to add the access-report page (D-Q4); add `features.yml` dependency and brief updates.
- [ ] Add F-008 terms to the glossary (proposed): Add the nine terms (support administrator, elevation, security event, alert, audit event, sensitivity label, retention label, client approver, approver group) to the human-owned `governance/harness/glossary.yaml` (P-02).
- [ ] F-008 follow-up tests and wiring (proposed): (a) add a test for a request submitted exactly at the period end (T071, `tests/integration/access-report.test.ts`); (b) add one assertion that fails when `mayBeSeenBy` is wrong (T089); (c) whoever mounts the background service passes `createRecordAuditClassifier` (`services/background/src/adapters/record-audit-classifier.ts`); it is required and fails closed, so a mount without it must fail loudly (related: "Wire start-local to mount the mocks"); (d) the T043 task text still says `hub_admin`; history only, the code says `hub_administrator`, and a person may correct the word at re-approval.
- [ ] Tamper-evident audit chain (proposed, PROPOSAL, differentiator): Each audit row carries the hash of the previous row, with a daily anchor, so a compliance reviewer can show that no entry was removed or changed. Carrying feature: F-034 Administration, or a new small feature after F-008; the product owner chooses (recommended: a new small feature, because the chain changes the audit store F-008 built). Needs an ADR and a G3 change request (audit table schema change). Not in the baseline, so it adds no requirement until a person accepts it.
- [ ] `features.yml` dependency and brief changes (proposed, for a person; human-owned file): add F-007 to `depends_on` of F-018 and of F-024 (F-007 OI-05); add F-008 to F-007's `depends_on` (record only); F-018's brief names Teams single sign-on.
- [ ] Fix F-002 circular dependency (proposed): `no-circular-dependencies` reports a cycle between `mocks/shared/run-manager.ts` and `mocks/shared/status.ts`; a person decides whether F-002 fixes it.
- [x] F-009 Joiners, movers and leavers: Directory pick-up (CON-01 member and account reads, all or nothing, alert at 30 minutes, refusal at 60), membership confirmed on every request, support access only while F-008 answers "elevated" and view only (CR-F009-04), job-control relay through the backend (CR-F009-06), 14 change records (pack 2.5.0, GEN-009-R1) played by F-043's engine (CR-F009-05). Simulated mode only: deliberately leaves out sandbox rows IT-02 to IT-04 and IT-115, elevation sandbox rows (SYS-012 has no sandbox; F-036), stale flags and the leaver handover list (FS-DQ-03, F-031), the Release 2 handover brief (FS-R2-18) and recertification (F-036). Not run: gitleaks; `npm run test:e2e` after the last `global-setup.ts` change. Overnight changes are not logged by the hub (DEC-F009-03, accepted). (Listed in W2 in `features.yml`; left here, see "Move F-009 and F-049 under W2".)
- [ ] Run F-009 checks left for a person (proposed): `handoff.md` §1 sandbox rows and §2 items: DEC-F009-08 Graph `$select` check, `directoryPickup` and `jobControl` in `environments/` profiles (the backend does not start without them), P-04 register entry, gitleaks, an e2e run with port 5173 free, and restoring F-010's tracked `test-results/` evidence before any snapshot.
- [ ] F-009 re-approvals and other features' files (proposed): F-006 G3 (CR-F009-04), F-043 G3 (CR-F009-05), F-004 CON-01 and identity mock specifications, F-008's PAM mock "Leaves out" line, the private network for the job-control relay (T-21, with F-011), and the seven glossary terms (joiner, mover, leaver, acting role, access change, change record, outage).
- [ ] F-009 follow-up fixes carried from the PR review (proposed): (1) scenario files expect only `target_received`; add a hub-side `siem_event` per played change and elevation so SC-009 fails when the hub does not react; (2) `startLocalSuite` never passes `supportAccess` into the records path or documents gateway (fails closed today); (3) `relay.ts` `tokenFor` failure gives a bare 500, not 503 with a log line; (4) three P10 tests never seen failing; (5) `listFolders` literal-scope cast; (6) FR-006 lasting role-group change has no seed case of its own.
- [ ] Decide F-009 support-access questions (proposed, security lead): overlapping elevations are flattened (highest level applied to every scope), which may need scope-and-level pairs from F-008's check; and whether a support administrator with no active elevation should also lose F-006's `technical` and `configuration` rights once the support step is wired.
- [ ] F-009 spec wording (proposed, product owner at next spec revision): SC-007, FR-025 and SC-011 "exactly one" means one per replica when hosted.
- [x] F-010 Web app shell: Shell frame, role-based navigation for the nine FS §2.2 roles, user menu, fail-safe "SIMULATED DATA" strip, error and empty states, privacy notice, command palette, Teams-tab support, `/api/me` 1.1.0 (`roles`, `environmentMode`) and the generated shell answer key (GEN-005). Deliberately leaves out business screens and S1 Home content (OI-04), the independent accessibility audit (OI-01), the Teams package and single sign-on (F-018), client brand, notice and help values (OI-03), and sandbox, Edge and real Teams runs (H9). Outside simulated mode sign-in fails closed against the mocks, so signed-in pages are checked end to end in simulated mode only (SC-003 narrowing accepted at G5). F-004's identity answer-key schema moved to 1.1.0 (board reader `not_allowed`).
- [ ] Person actions carried from F-010's G5 (proposed): Before G7: the Year 8 reading-level review of every shell message (H7), the dependency-cruiser rule that product code never imports `data/synthetic/answer-key` (H3), the glossary terms "hub user", "navigation item" and "environment mode" (H4), and installing `pipeline/proposed/ci-f010-additions.yml` (H5). Also: the security lead confirms the Teams host list in `TEAMS_FRAME_ANCESTORS` in sandbox (H6); place any 1.1.0 UST profile under `environments/` (H8).
- [ ] F-010 follow-up fixes (proposed, carried at G5): (1) Navigation and More panel mark the current item from the cleaned path, so `/stakeholders/` gets `aria-current` (FR-021), with a component test; (2) `second-brand.json` overrides `font.size.body` and a unit test applies a valid override, noting spacing is fixed by FS §9.2 (FR-017); (3) move the contrast and performance evidence out of `test-results/` into the feature folder, and a person stops tracking `test-results/`; (4) fix the stale GEN-005 line in the "How to read this change" note.
- [ ] Align F-010 and F-004 documents at their next change (proposed): F-010 `plan.md` "Rollback" (pack 2.3.0, not 2.2.0) and opening-failure text (F-004's message, T108), catalogue path `packages/navigation-catalogue/`, the strip "unknown" rule in `data-model.md` 1.4 and `contracts/shell-ui.md`, the notice panel sentence, `frame-ancestors` on the dev server, `test-strategy.md` FR-010 and SC-003 rows; spec wording I5, I6, D1, I9; F-004 `data-model.md` for `not_allowed` active accounts and `F010-no-hub-role`.
- [ ] Hand the group-to-role mapping to F-006 (proposed): F-010 put the mapping in the environment profile (`identity.hubGroupRoles`) and refuses an account with no role (`no_hub_role`); F-006, which owns the mapping (F-010 D2), builds on that setting rather than adding a second one. (review: F-006 reads `identity.hubGroupRoles` but kept F-010's `hub-roles.ts` and added `rolesOfGroups`, so two mapping rules exist; see "Decide F-006 open items".)
- [ ] Client brand, privacy notice and help values (proposed, for people): The design lead records the client's brand token values and the client's privacy owner supplies the notice text, Acknowledgement of Country, help and support values; needed before a client release (OI-03, G7).
- [x] F-011 Azure hosting as code: Environment profile schema, profile check, Bicep templates (SIM-DEV, SIM-INT, SIM-DEMO and the shared mock hub) and a proposed UST profile; nothing applied, no sign-in. Deliberately leaves out any deployment pipeline (D-03), client environments, drift handling, tenant-side just-in-time elevation (D-09) and the installed `infra` CI job. Not run: gitleaks, the YAML parse of `pipeline/proposed/infra.yml`, sandbox checks S-01 to S-10; T068, T071, T075 and T081 stay unticked. (F-002's mock-host and F-012's durable-store and `/health/ready` notes were planned into this feature.)
- [ ] Add a deployment feature (proposed): Carries AZ-12, the pipeline part of AZ-13 and NFR-ARC-05 (D-03), plus drift, failed-deployment handling and certificate-expiry alerting; F-011 only describes hosting.
- [ ] Run F-011 checks left for a person (proposed): Run gitleaks and a YAML parse of `pipeline/proposed/infra.yml`, install it as `.github/workflows/infra.yml` with `infra` as a required check, settle T075's wording, then tick T068, T071, T075 and T081.
- [ ] Run F-011 sandbox checks S-01 to S-10 (proposed): A person runs the preview, TLS, entry-point, mock-hub, budget (AUD) and recovery checks in the UST tenant, and confirms the tag exemption list and the six built-in role ids.
- [ ] Mock package container image, `/health` and mock-key read (proposed): F-002 has none of the three that the mock hub needs (F-011 A-01); assign them to a feature.
- [ ] Tenant-side set-up for the UST profile (proposed): A person makes the just-in-time eligible assignments (D-09, P-06) and supplies the named-reference values from a store outside the repository.
- [ ] F-011 contract and wording fixes (proposed): G3 change request to add property descriptions to the profile schemas or relax TS-18; correct the quickstart file name; tell the standard's owner about the extra tag-exempt types.
- [x] F-012 Background service and scheduled work: Provide background service and scheduled work. Simulated mode only: one synthetic test job, in-memory stores, test stand-ins for sign-in, roles, elevation, audit log and support alerts; sandbox runs, real CON-09 limits, durable restart and the live-ready Power Automate interface check deliberately left out.
- [ ] Hold-aside condition for business jobs (proposed): No business job may use hold-aside until DEC-F012-02 (durable stores) closes at F-011 G3, because held-aside items keep content with no time limit (constitution P20). (review: F-018 and F-024 rely on it to store a document after a SharePoint outage, since CON-05 keeps no queue (F-007 Q3).)
- [ ] Person-run F-012 sandbox evidence (proposed): Run CON-09 contract tests against Evo-Sim, set the real request and time limits (DEC-F012-01), run the request usage report (SC-005) and the IT-77 sandbox leg, and run Spectral on the four contract files.
- [ ] Human-owned file changes from F-012 (proposed): Add the `product-code-never-imports-stand-ins` rule to `.dependency-cruiser.cjs`, and decide with an ADR whether `js-yaml` is declared as a dev dependency (used by `tests/support/contract-shape.ts`).

## Handoff to W2: MVP / Pilot
**Proposal** (wave W1 replanning, 2026-12-04). Every W1 feature in `features.yml` is merged
(F-001 to F-008, F-010, F-011, F-012, F-043, F-048; F-009 moved to W2). A person decides what
becomes W2's foundation. `features.yml` lists only F-013. Constitution 1.4.0 (proposed) adds P3
"one definition per shared concept" and P10 "served when started"; see
`governance/packs/constitution/amendment-notes.md`.

### Foundation prerequisites the next wave needs
- [ ] One start command that serves everything built (proposed): `npm run start:local` mounts every mock and starts the BFF and background service with all merged routes wired, plus a shared test helper that starts the system the same way. Why: F-013 and every W2 screen call BFF routes end to end; F-006 (T120: every route 503 when started), F-007 (T098: probe ran no document doors) each found this late; F-008's mocks reached the start command only through F-043's local environment. (review: F-013 built the shared start path, `startSystem()` and the served-contracts list, and moved eight tests onto it; a person decides whether this closes the item.)
- [ ] One group-to-role mapping, one door vocabulary, one rule-id list per mock (proposed): F-049 already carries the first two (R-F-006 decisions); a per-mock rule-id list prevents another RS-14 clash (F-006 CR-F006-02). Why: F-013's role-based screens and F-015's role lens read roles, and F-010 and F-006 built two mappings.
- [ ] Security scan, secret scan and contract lint commands (proposed): a `package.json` security-scan command (F-006 T123: none exists), gitleaks in the pipeline, and an ADR for Spectral (F-005 T091, F-008 T111, F-007, F-012, F-043). Why: AGENTS.md asks for five checks before "done", and the scan was "not run" in F-004, F-005, F-006, F-007, F-011, F-043 and F-048.
- [ ] Install the delivery pipeline and branch protection (proposed): install `pipeline/proposed/` files (`ci-f004-additions.yml`, `ci-f010-additions.yml`, `infra.yml`, F-006's layering rule) and the required checks. Why: F-001 left the installed workflow for a person, and each later feature added a proposed file that is still not running.
- [ ] Test-first controls (proposed): an E06 reject rule for a test with no recorded failing run, a commit-order check, and tasks-template wording that tests are not optional. Why: P10 gaps were reported in eight W1 features (F-004 to F-008, F-010, F-011, F-043), and the human decision has been repeated since F-005.
- [ ] `.dependency-cruiser.cjs` rules in one batch (proposed, human-owned file): MSAL imports only in `apps/web/src/shared/direct/` (F-004), no product import of the answer key (F-010), no product import of test stand-ins (F-012), F-006's layering rule, and the F-002 circular dependency. Why: W2 adds many modules on these boundaries.
- [ ] Contract ownership check (proposed): a CI check that flags edits under another feature's `specs/*/contracts/` with no change request. Why: F-006, F-007, F-008 and F-010 each edited another feature's approved contract with no task.
- [ ] Durable stores decision (proposed): close DEC-F012-02 and decide where kept replies live (an ADR, F-006 notes). Why: F-018 and F-024 rely on hold-aside after a SharePoint outage (F-007 Q3), and P20 forbids open-ended copies.
- [ ] Real Dataverse solution before the first sandbox run (proposed): see the F-005 item above. Why: all W1 access evidence is simulated (F-006 DEC-F006-17); P18 says it must come from real services.

### Debt carried over
- [ ] Person-run checks from W1 (proposed): the "Run F-0xx checks left for a person" items above for F-004, F-005, F-006, F-007, F-008, F-011, F-043 and F-048, and the open convergence tasks F-003 T061 (residency of 12 SYS entries), F-007 T100 (intermittent T-SET-03), F-011 T081, F-043 T135 and T136, and F-048 T086 and T087.
- [ ] Glossary batch (proposed, term owner): the terms waiting from F-004, F-005, F-006, F-008, F-010, F-043 and F-048, in one review rather than seven.
- [ ] Data-pack fixes (proposed): F-048's `required-values.schema.json` `oneOf` defect, the SYS-009 agreed answer and the seed version check.
- [ ] F-010 follow-up fixes and intermittent tests (proposed): see the F-010 and F-007 items above.
- [ ] Correct F-008's start-local record (proposed): `handoff.md` says T098, T099, T102 and T112 were not built; `tasks.md` ticks all of them, and the code now mounts the three mocks through F-043's local environment (Inferred). A person confirms and updates `handoff.md`, and records the SYS-001 identity review that the full start test needs (FR-033).

### Roadmap changes proposed
- [ ] Move F-009 and F-049 under W2 (proposed): `features.yml` already places both there. (review: F-009 is now merged; moving it only changes where its ticked entry is shown.)
- [ ] Show F-043 and F-048 under W1 (proposed): `features.yml` places them in W1; this file shows F-043 under W3 and F-048 under W1's foundation.
- [ ] Wave placement of F-037 to F-042 (proposed): still W2 in `features.yml` and W3 here (Wave 1 review item).
- [ ] Retire the W1 "Complete deferred Local pack scale and checks" item (proposed): F-048 delivered it except real-list screening, which F-036 carries.

## Wave W2: MVP / Pilot
**Goal (Source: current task):** The MVP functions of FS section 6, usable end to end in simulated mode and ready for sandbox testing.

### Foundation
- [x] F-013 Record screens framework: Provide the record screens framework. Deliberately leaves out any generic write door (the form is proved through a test-only door, GAP-F013-01), the timeline (Story 5, FR-029, moved to F-016), global and meaning search (F-028), and the hosted cursor key (OI-F013-04). Secret scan, Spectral, dependency-cruiser rules, the pilot performance run and worth-fixing items W2, W4 to W11, W15 to W20 and W22 are carried to G7.
- [ ] Run F-013 checks left for a person (proposed): gitleaks, Spectral on `records-bff.openapi.yaml`, the dependency-cruiser rules, the Edge e2e run (`SRIH_BROWSER_CHANNEL=msedge`), the performance suite against the pilot environment, the G7 worth-fixing items above, re-approval of F-005's approval record if CR-F013-06 made it STALE, and OI-F013-01 (confirm Dataverse `$orderby` with paging and search `selectColumns` against the vendor's documentation).
- [ ] F-013 start-path follow-ups (proposed, from PR review pass 2): N1, a part whose `ready()` never settles is left running when the start time runs out; N4, the probe plan covers only the issue list (not commitments) and the plan file holding simulated tokens is not removed at stop; N6, the runbook should say record doors are proved only through the test helper; N3, a wrong file name in a `useSave.ts` comment. Still present in the code (Inferred, read at replanning).
- [ ] Hosted cursor key for the record doors (proposed, OI-F013-04): F-011 is merged, so a follow-up supplies one shared `cursorKey` to every hosted backend instance from configuration; until then every read door answers 503 in hosted mode. Before the first sandbox run.
- [ ] FS-ACC-10 to F-008 (proposed): F-013 handed FS-ACC-10 to F-008, which is already merged; a person names a follow-up or another carrier.

### Features
- [ ] Carrier for S1 Home content (proposed): No feature brief builds the Home page's hero, four tiles, three card rows and help strip (F-010 OI-04); the F-010 shell shows Home with an empty state until a feature is named.
- [ ] F-014 Stakeholder register and organisation structure: Provide the stakeholder register and organisation structure. (review: its first write door repeats F-013 Story 4 scenarios 2 to 11 end to end, closing GAP-F013-01.)
- [ ] F-015 Role lens: Provide the role lens. (review: fills F-013's role filter slot, FS-ROL-01.)
- [ ] F-016 Interaction history: Provide interaction history. (review: receives F-013 Story 5 and FR-029 as approved at G2, FS-INT-04, SYN-TIM-01 and the people and role chips on timeline entries; fills the record page's timeline slot.)
- [ ] F-017 Outlook mail and calendar connectors: Provide Outlook mail and calendar connectors. (review: F-043 clarification S1, data classes for government mail and calendar, must be settled before its G3.)
- [ ] F-018 Capture: Provide capture capability. (review: add F-007 to `depends_on` (F-007 OI-05); the brief names Teams single sign-on; confirm it also names the Teams app package (F-010 OI-02), and run the F-010 shell in a real Teams client and Edge (F-010 H9); its plan carries an end-to-end IT-122 test, FS-CAP-09 (storing email attachments) and the SC-013 check that its code makes no CON-12 label call and stores only through CON-05 (F-007 OI-04, §4f).)
- [ ] F-019 Assistant connector and AI controls: Provide the assistant connector and AI controls. (review: carries SYN-SEED-06, the assistant mock's seed, from F-005; with F-028 carries FS-ACC-06 and NFR-AI-04 for documents, from F-007.)
- [ ] F-020 AI capture (inbound): Provide inbound AI capture.
- [ ] F-021 Commitments and obligations: Provide commitments and obligations capabilities.
- [ ] F-022 Issues, positions and message library: Provide issues, positions and a message library.
- [ ] F-023 Risk and escalation register: Provide the risk and escalation register.
- [ ] F-024 Documents and correspondence: Provide documents and correspondence capabilities. (review: add F-007 to `depends_on` (F-007 OI-05); carries label changes on upload from F-008; its plan carries an end-to-end IT-122 test, FS-DOC-02 and FS-DOC-03, and the SC-013 check that its code makes no CON-12 label call and stores only through CON-05; linking a document to more records must not widen who may see the file (F-007 P-02).) (review: pass F-009's `startedBackend.supportAccess` into the records services and documents gateway, unless F-009's follow-up wires it first.)
- [ ] F-025 Priority, relationship status and heat map: Provide priority, relationship status and a heat map.
- [ ] F-026 Accountability view: Provide the accountability view.
- [ ] F-027 Dashboards and role-based reporting: Provide dashboards and role-based reporting. (review: receives FS-RPT-06 and fills F-013's personal filter, chart and export slots, with F-033.)
- [ ] F-028 Ask in plain English and Copilot assistant: Provide plain-English questions and a Copilot assistant. (review: add NFR-DAT-10, search by meaning, to its entry; F-005 gives keyword search only; with F-019 carries FS-ACC-06 and NFR-AI-04 for documents, from F-007.)
- [ ] F-029 Assistant interface for other assistants: Provide an assistant interface for other assistants.
- [ ] F-030 One-click briefing pack: Provide a one-click briefing pack.
- [ ] F-031 Data quality, stewardship and weekly digest: Provide data quality, stewardship and a weekly digest.
- [ ] F-032 Notifications: Provide notifications.
- [ ] F-033 Migration, import and knowledge capture: Provide migration, import and knowledge capture capabilities. (review: receives FS-MIG-06 from F-013.)
- [ ] F-034 Administration: Provide administration capabilities. (review: F-010's Admin navigation item opens a "not ready yet" page until F-034 fills it; FS §9.3 has no navigation item for the audit and access report page, so the SRIH Compliance Reviewer sees Home only until F-034 adds one (F-010 D5), with the security lead.)
- [ ] F-035 Activity feed and light social features: Provide an activity feed and light social features.
- [ ] F-036 Pilot readiness: Provide pilot readiness. (review: supply the CON-08 request limit and run P-RATE-01 (F-005 DEC-F005-05); likewise the CON-05 request limit and headroom (F-007 DEC-F007-13) and the 15-minute document move on real SharePoint (FS-ACC-07); include person-run sandbox parity, deferred live-certification boundaries, named Evoenergy showcase approval; F-004's certification-before-live (NFR-INT-12), `Directory.Read.All` approval and the rule not to show an unscreened identity seed to a client (FR-032); and the deferred Local pack scale revealed by F-002 and F-003, now closed by F-048 except real-list office-holder screening, its clearance flag, OI-01 (rejected candidates inferred by comparing builds) and A-03; also include the F-011 sandbox checks S-01 to S-10; also confirm the copied Power Automate interface (plan OI-02) and run the full IT-127 outside-recipient check from F-012; also decide F-043's open O3, who builds sandbox play for the scenario engine, before its G3; F-010 recommends F-036 carry the independent WCAG 2.1 AA audit of all MVP screens (OI-01) and confirm the shell's load budget on a standard client laptop (NFR-PERF-11).) (review: also F-009's elevation rows IT-24, IT-36 and IT-74, which have no sandbox and need the client's Test environment, and NFR-SEC-A08 recertification.) (review: also NFR-PERF-01 and NFR-PERF-09 from F-013.)
- [ ] F-044 Contact updates from public directories: listed in `features.yml` (W2); added here by the Wave 1 review.
- [ ] F-045 Policy and consultation watch: listed in `features.yml` (W2); added here by the Wave 1 review.
- [ ] F-046 Links to an approved enterprise system: listed in `features.yml` (W2); added here by the Wave 1 review.
- [ ] F-047 Integration console: listed in `features.yml` (W2); carries BI-21; added here by the Wave 1 review.

## Wave W3: Remaining connectors
**Goal (Source: current task):** A real connector and a mock for every wave 2 and wave 3 backend, proven in simulated mode. None is switched to live.

### Foundation
- [ ] Redesign generic wider-backend synthetic data for an approved real product (proposed): Trigger at the G3 gate of the feature assigning a real product to a generic backend; redesign objects, fields, operations and answer keys without inventing them beforehand.

### Features
- [ ] F-037 Public feeds and consultation portal connectors: Provide public feeds and consultation portal connectors.
- [ ] F-038 Approved enterprise system connector: Provide the approved enterprise system connector.
- [ ] F-039 Dynamics 365, Power Apps and Power Pages connectors: Provide Dynamics 365, Power Apps and Power Pages connectors.
- [ ] F-040 Azure integration services connector: Provide the Azure integration services connector.
- [ ] F-041 SaaS product connector: Provide the SaaS product connector.
- [ ] F-042 Data warehouse, database and reporting tool connectors: Provide data warehouse, database and reporting tool connectors.
- [x] F-043 Scenario engine and simulation support: Scenario engine with fast and step timing, plus SIM-RT-08 time control carried from F-012. Simulated mode only: deliberately leaves out sandbox play through Microsoft Graph (O3) and the direct-call list (SIM Q13, N21). The SC-004 canary part was "not run" pending F-048; `depcruise`, gitleaks, Spectral, `npm ci` (T135) and the missing fail-first evidence (T136) are still open; glossary terms (I3) and the SC-008 analyst are for a person.
- [ ] Run F-043 checks left for a person (proposed): Run T135 (`depcruise`, gitleaks, Spectral on the six contract files, `npm ci`), record T136 fail-first evidence, and run the SC-004 canary now that F-048 is merged.
- [ ] Add F-043 terms to the glossary (proposed): Add the terms the F-043 code names use to the human-owned `governance/harness/glossary.yaml` (analysis I3, CHK011); pick the SC-008 analyst.
- [ ] Sandbox play for the scenario engine (proposed): Decide who builds play of the same scenario file in sandbox mode through Graph and the mock hub's control endpoints (SIM-RT-05, SIM-RT-08; clarification O3); decide before F-036 reaches G3. (Also review F-036.)
- [ ] Data classes for government mail, calendar and Teams (proposed): The catalogue owner confirms the SYS-002 and SYS-003 entries (clarification S1) before F-017 reaches G3. (Also review F-017.)
- [ ] Confirm the direct-call list (proposed): Settle SIM Q13 / NFR N21 with UST architecture and the client's cyber team; F-043 reads the list as a setting and fronts nothing while it is empty.

## Proposals from the Wave 1 review (2026-12-03)
**Proposal** (product owner asked for these to be recorded, 2026-12-03). None is scope until a feature gate takes it. Source: Wave 1 alignment and differentiator review against business intent 1.0 (BI-01 to BI-21) and the v0.9 intent documents.

Roadmap fixes:
- [ ] Wave placement of F-037 to F-042 (proposed): `features.yml` places them in W2; this document shows them in W3. Align the two at the next replanning.
- [ ] Name a carrier for retention, legal hold and disposal (proposed): NFR-DAT-04/05; F-005 archives "except under an approved disposal rule" that no feature builds.
- [ ] Name a carrier for the real Dataverse solution (proposed): BI-15; today records exist only against the records mock.
- [ ] Name a carrier for service levels and the 200-user load test (proposed): RTO 4h, RPO 1h, 200 users, 3 s; possibly F-036.
- [ ] Name a carrier for keeping the old system read-only at MVP, and for the due-diligence pack (proposed): possibly F-033 and F-036.
- [ ] R2 placeholder for the pitch's unique features (proposed): message guard, team alignment alerts, Board trust score and policy-to-people links have no carrier.
- [ ] G02 before F-035 specify (proposed): "follow" in BI-04 / FS-SOC-02 against the Founding Principles ("leave out follows").
- [ ] G02 before F-028 plan (proposed): NFR-DAT-10 "search by meaning" against "no separate AI index in MVP".
- [ ] Lower-sensitivity moves (proposed, from F-007 OQ-F007-LOWER, option (b) decided at F-007's pr gate): F-006's cascade passes the person's justification in the move request and F-007's port passes it to CON-12 (additive). Build before the first sandbox run. (review: F-006's cascade moved to F-049.)

Differentiators, ranked by value for cost (each with its carrier):
- [ ] X2 "Why can I see this?" on every record (proposed): F-013, reading F-006's access receipts. BI-17. (review: F-006 gives receipts only on entries its log holds (P-06a option A), not on every allowed read.) (review: F-013 built only the record page's slot, filled with proving words; no feature is named to fill it.)
- [ ] X4 Audience preview before store, move, share, mention or send (proposed): F-024, F-035, F-030, F-032. BI-17, BI-19.
- [ ] X11 Leaver handover list, without AI (proposed): F-031 (P-01 from F-009). BI-01, BI-18.
- [ ] X1 Ctrl+K quick capture: log interaction, new commitment, note, record search (proposed): F-013, F-018, F-028. BI-01, BI-04, BI-03.
- [ ] X5 Impact preview for access changes (proposed): F-006 follow-up or F-034. BI-17, BI-18. (review: F-006 built the impact route (four totals, administrator only); its answer-key check is F-049's.)
- [ ] X8 Ring-fence canary board for compliance (proposed): F-034 or F-036. BI-17, BI-10.
- [ ] X15 Simulated-data watermark on every export (proposed): F-027, F-030, F-033. BI-02, BI-19.
- [ ] X12 Elevation receipt to the client approver when UST access ends (proposed): F-008 follow-up or F-034. BI-17, BI-10.
- [ ] X3 Tamper-evident audit chain (proposed): new small feature or F-034. BI-10, BI-17.
- [ ] X7 Source re-check on click, labelled "from records" or "AI" (proposed): F-028, F-030. BI-16.
- [ ] X14 Pre-meeting brief offered on calendar match (proposed): F-030, F-018. BI-01, BI-16.
- [ ] X13 Mixed-message early warning inside one scope (proposed): F-025 or F-031. BI-01.
- [ ] X10 Record trust badge (proposed): F-031, F-033, F-013. BI-01.
- [ ] X6 Role-conflict prompt in the role lens (proposed): F-015. BI-01.
- [ ] X9 "What this cannot prove" card per connector (proposed): F-047. BI-21, BI-08.
- [ ] Access change receipt for movers (proposed, from F-009 spec feedback 1): F-032. BI-17.
- [ ] Keyboard command palette (proposed, from F-013 spec review): Ctrl+K to go to any record the user may open and run any action the backend allows, with recent and pinned records; the hook is in F-013's list and record blocks, completed by F-034. BI-04, BI-17. (review: F-013 built "Go to record" for the shown page and a quick-create registry; capture actions are F-034's or later.)
- [ ] Revocation proof for leavers (proposed, from F-009 plan feedback 1): for each leaver, the time from the directory change to the hub's first refusal, shown as a measured "access removed within the hour" figure on the access dashboard and exportable for audit. F-027 (reads F-009's permission.change and refusal events). BI-17.
- [ ] Support-access transparency (proposed, from F-009 PR review): after each support elevation ends, the owner of each record a support administrator opened gets one list of exactly what was seen, when and under which approved request, so break-glass access is visible to the people it affects. F-032 (reads F-009's elevation and record.read events). BI-17.
- [ ] Relationship coverage gaps on the organisation tree (proposed, from F-014 spec review): each unit in the tree the user may open shows a small marker when it has no primary owner or no recorded contact in the last 90 days, with a filter "units with gaps", so a team sees where its relationships are thin before a consultation starts. Counts only what the user may open. F-014 tree hook, figures from F-016 and F-025. BI-01, BI-17.

## Sequencing notes
**Source (current task):** W1 establishes the running skeleton and shared identity, access, storage, connector and mock foundations before the remaining W1 capabilities. W2 follows with the MVP/Pilot functions, with F-013 as its prerequisite foundation for the record screens. W3 follows the MVP/Pilot wave to deliver the remaining connectors; its goal requires simulated-mode proof and excludes live mode. F-003 also adds one conditional W3 foundation for redesign when a generic wider backend receives an approved real product.

## Terms used
| Term | Status |
|---|---|
| Stakeholder | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Organisation | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Interaction | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Commitments | Source-provided feature label; retained verbatim, not treated as a glossary approval. |
| Risk | Source-provided feature label; retained verbatim, not treated as a glossary approval. |

## Sources used
| Path / source | Version | SHA-256 (first 12) |
|---|---|---|
| `prompts/roadmap.md` | Repository prompt; no version stated | Not recorded |
| User-provided wave goals and feature sequence in the current request | Current request | N/A (not a repository file) |
| `specs/001-repository-skeleton-and-delivery/spec.md` | Feature F-001 specification | `785aaa6040ab` |
| `specs/001-repository-skeleton-and-delivery/plan.md` | Feature F-001 plan | `d529b20de018` |
| `specs/001-repository-skeleton-and-delivery/tasks.md` | Feature F-001 tasks | `464e62ba82e2` |
| `specs/001-repository-skeleton-and-delivery/analysis.md` | Feature F-001 analysis | `2f05722ccdbf` |
| `specs/001-repository-skeleton-and-delivery/implementation-notes.md` | Feature F-001 implementation hand-off | `01dce79e20a8` |
| `specs/002-connector-framework-and-mock/spec.md` | Feature F-002 specification | `2f74236774ef` |
| `specs/002-connector-framework-and-mock/plan.md` | Feature F-002 plan | `03b84aa6cf4f` |
| `specs/002-connector-framework-and-mock/tasks.md` | Feature F-002 tasks | `4f4842812d99` |
| `specs/002-connector-framework-and-mock/analysis.md` | Feature F-002 analysis | `fc34c154729f` |
| `specs/003-synthetic-data-pack-and/spec.md` | Feature F-003 specification | `ac05ea7b8117` |
| `specs/003-synthetic-data-pack-and/plan.md` | Feature F-003 plan | `6b43422e2c4f` |
| `specs/003-synthetic-data-pack-and/tasks.md` | Feature F-003 tasks | `7a7fb9fe2d40` |
| `specs/003-synthetic-data-pack-and/analysis.md` | Feature F-003 analysis | `cd2f0800c8b9` |
| `specs/003-synthetic-data-pack-and/implementation-notes.md` | Feature F-003 implementation hand-off | `8a50537217a8` |
| `specs/012-background-service-and-scheduled/analysis.md` | Feature F-012 analysis | Not recorded |
| `specs/012-background-service-and-scheduled/implementation-notes.md` | Feature F-012 implementation hand-off | Not recorded |
| `specs/048-local-data-pack-at/analysis.md` | Feature F-048 analysis | Not recorded |
| `specs/048-local-data-pack-at/implementation-notes.md` | Feature F-048 implementation hand-off | Not recorded |
| `specs/011-azure-hosting-as-code/analysis.md` | Feature F-011 analysis | Not recorded |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | Feature F-011 implementation hand-off | Not recorded |
| `specs/011-azure-hosting-as-code/clarifications-pending.md` | Feature F-011 decisions D-01 to D-11 | Not recorded |
| `specs/004-sign-in-with-entra/implementation-notes.md` | Feature F-004 implementation hand-off (141 of 141 tasks) | Not recorded |
| `specs/004-sign-in-with-entra/clarifications-pending.md` | Feature F-004 open items | Not recorded |
| `specs/043-scenario-engine-and-simulation/analysis.md` | Feature F-043 analysis | Not recorded |
| `specs/043-scenario-engine-and-simulation/tasks.md` | Feature F-043 tasks (T135, T136 open) | Not recorded |
| `specs/005-record-store-connector-and/analysis.md`, `implementation-notes.md`, `review/replanning-items.md` | Feature F-005 analysis, hand-off and replanning items | Not recorded |
| `specs/043-scenario-engine-and-simulation/clarifications-pending.md` | Feature F-043 open items O3 and S1 | Not recorded |
| `specs/008-audit-labels-security-monitoring/handoff.md`, `tasks.md` | Feature F-008 hand-off and tasks (all ticked) | Not recorded |
| `docs/review/R-F-008-replan-feedback-1.md` | Replan feedback 1, items 1 to 5 | Not recorded |
| `specs/010-web-app-shell/spec.md`, `plan.md`, `tasks.md`, `analysis.md` | Feature F-010 artifacts (112 of 112 tasks ticked) | Not recorded |
| `specs/010-web-app-shell/implementation-notes.md`, `review/impact.md`, `reviews/pr-review.md` | Feature F-010 hand-off, impact and code review | Not recorded |
| `governance/approvals/010-web-app-shell/G5.yaml` | F-010 G5 approval, 2026-12-03 (carried items) | Not recorded |
| `specs/007-document-store-connector/spec.md` | Feature F-007 specification | `faeba7bbea25` |
| `specs/007-document-store-connector/plan.md` | Feature F-007 plan | `c8c160772b3f` |
| `specs/007-document-store-connector/tasks.md` | Feature F-007 tasks (T100 open) | `610b6a5f47ed` |
| `specs/007-document-store-connector/analysis.md` | Feature F-007 analysis | `a2f441568509` |
| `specs/007-document-store-connector/implementation-notes.md` | Feature F-007 implementation hand-off | `344878c5b2f3` |
| `specs/007-document-store-connector/sandbox-handoff.md` | Feature F-007 person-run items | `5d0e40820a98` |
| `specs/007-document-store-connector/review/replanning-items.md` | Feature F-007 replanning items 1 to 6 | `805b74e93d7c` |
| `specs/006-access-model/spec.md` | Feature F-006 specification | `96fd3dc3aafd` |
| `specs/006-access-model/plan.md` | Feature F-006 plan (DEC-F006-17) | `8a189013054f` |
| `specs/006-access-model/tasks.md` | Feature F-006 tasks (114 ticked, 10 moved or carried) | `54690420476a` |
| `specs/006-access-model/analysis.md` | Feature F-006 analysis (N1, L3) | `3f7c980f3097` |
| `specs/006-access-model/implementation-notes.md` | Feature F-006 hand-off (T107, T111, revise rounds 1 to 3) | `8528a64a8334` |
| `specs/006-access-model/change-requests.md` | Feature F-006 CR-F006-01 to -04 | `3eb4e4641335` |
| `specs/006-access-model/clarifications-pending.md` | Feature F-006 open defaults | `67b400e9ad65` |
| `specs/006-access-model/threat-model.md` | Feature F-006 residual risks (CHK035) | `25a6caf70b9c` |
| `specs/006-access-model/review/impact.md` | Feature F-006 impact on other features | `db1c9d187406` |
| `specs/009-joiners-movers-and-leavers/handoff.md`, `implementation-notes.md`, `change-requests.md`, `review/impact.md` | Feature F-009 hand-off, notes (61 of 61 tasks), CR-F009-04 to -06, impact | Not recorded |
| `specs/009-joiners-movers-and-leavers/reviews/pr-review.md` (passes 1 and 2), `review/pr-feedback-1.md` | Feature F-009 PR review and carried findings | Not recorded |
| `specs/013-record-screens-framework/spec.md` | Feature F-013 specification | `46d06b2158a4` |
| `specs/013-record-screens-framework/plan.md` | Feature F-013 plan (hand-offs, OI-F013-01 to -04, GAP-F013-01) | `9b1632e95216` |
| `specs/013-record-screens-framework/tasks.md` | Feature F-013 tasks (40 of 40 ticked) | `9f927dd0eea1` |
| `specs/013-record-screens-framework/analysis.md` | Feature F-013 analysis | `510862a6b3d6` |
| `specs/013-record-screens-framework/implementation-notes.md` | Feature F-013 hand-off | `991dc533e10f` |
| `specs/013-record-screens-framework/reviews/pr-review.md` (pass 2), `review/*-feedback-1.md` | Feature F-013 PR review (N1 to N6) and G10 decisions | Not recorded |
| `governance/approvals/013-record-screens-framework/G5.yaml` | F-013 G5 approval, 2026-12-04 (items carried to G7) | Not recorded |
