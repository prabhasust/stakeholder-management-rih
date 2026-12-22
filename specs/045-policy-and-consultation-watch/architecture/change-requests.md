# Change requests: F-045

**Status**: Proposed for G3. All additive; none breaking (API-10). The architect approves the CRs on feature-owned
files at G3. Items marked **human-owned** are drafts for their owners; F-045 does not edit those files.

| CR | Owner of the file | What changes | Why | ADR |
|---|---|---|---|---|
| CR-F045-01 | F-014 (canonical model `link.schema.json`), F-005 mock link rule | `x-artefact-tables` gains `srih_watchitem`; a `srih_link` row whose artefact starts `watchitem:` may change `state` to `archived` (issue links stay never-archived, as F-022 decided) | FR-007, FR-008 | ADR-F045-05 |
| CR-F045-02 | F-005 (`packages/canonical-model`, `connectors/record-store`, `mocks/record-store`, `record-store-webapi.openapi.yaml`, `records-seed.schema.json`); F-002 (`mocks/shared/persona.ts`) | Five tables; rules RS-W1 to RS-W5; persona `MOCK-RECORDS-POLICY-WATCH-PERSONA`; `createPolicyWatchCallContext`; `PolicyWatchStorePort` | FR-001, FR-002, FR-006 to FR-010 | ADR-F045-01, ADR-F045-05 |
| CR-F045-03 | F-006 (`access-bff.openapi.yaml` Problem) | `reason` enum gains `already_decided`, `not_suggested`, `receipt_not_found`, `receipt_other_consultation`, `not_a_consultation`; optional properties `decidedByRole` (string ≤ 100, general), `decidedOutcome` (`accepted` \| `rejected`), `receiptConsultationTitle` (string ≤ 300, public), each only with type `refused` | US2-11, US3-2, US3-3 | ADR-F045-02 |
| CR-F045-04 | F-022 (`apps/web/src/features/issues/IssuePage.tsx`) | Read `recordPageSlotsOf("srih_issue").summarySections` after the fixed cards | FR-009 | — |
| CR-F045-05 | F-034 (`packages/settings-catalogue`, `services/bff/src/admin/`) | A `list` definition with `limits.allowed` refuses an item not in it (400 field value, nothing changes) and writes an access-log `refused` entry with `detail` `sourceNotApproved`, the key and the caller | FR-013, US4-10 | — |
| CR-F045-06 | F-043 (`mocks/scenario-engine/run-controller.ts`, `target-map.ts`) | `tick` passes the run's `connectorAccess()` grants to the job trigger callback (optional second argument) | FR-017; DEC-F037-20 | ADR-F045-04 |
| CR-F045-07 | F-002 (`mocks/shared/request-log.ts`) | Optional `persona` on each `MockRequestLog` entry; the records mock fills it | SC-002, US2-9 | — |
| CR-F045-08 | F-012 (`services/background/src/domain/job-runner.ts`, `job.ts`) | `start(jobId, trigger?)` and optional `JobRunContext.trigger` `{simulatedTime?, grants?}` | FR-017 | ADR-F045-04 |
| CR-F045-09 | F-010 (`packages/navigation-catalogue`, `packages/access-model/areas.ts`) | Navigation item `policy-watch` in group `engagement`, path `/policy-watch`, area for every role that may see watch items | FR-003 | — |
| CR-F045-10 | F-003 / F-048 (`data/synthetic/`) | Generator modules `policy-watch-plan.ts`, `policy-watch-items.ts`, `policy-watch-answer-key.ts`, templates, seed routing for new SYS-006 records and new `72`/`73`/`74` items; pack minor version; all seeds re-derived | FR-018 to FR-022 | — |
| CR-F045-11 | F-043 (`mocks/ring-fence-probe/door-registry.ts`), F-006 (`tests/security/ring-fencing-surfaces.ts`) | `RECORD_DOORS` gains `policy-watch-list`, `policy-watch-item`, `policy-watch-linked`; `builtBy` union gains `"F-045"`; `POLICY_WATCH_SURFACES` rows | FR-005, FR-016 | — |
| CR-F045-12 | F-013 (`scripts/local-system/served-contracts.ts`, `system-definition.ts`), F-012 (`scripts/start-background-simulated.ts`) | Serve `policy-watch-bff.openapi.yaml`; register `policy-watch-read` with the background service and the `tick` triggers | FR-016; P10 | — |
| CR-F045-13 | F-045 (`contracts/policy-watch-bff.openapi.yaml`) | Apply the findings of the Spectral lint run by a person (H4) to the contract. Additive or wording only: no operation id, path, status code or property name changes. Done by task T113; the contract is listed for G3 re-approval at the code gate | FR-016; DEC-F045-16 (tasks gate feedback 1, finding 4) | — |
| CR-F045-14 | F-014 (`apps/web/src/shared/records/record-page-slots.ts`), F-014 person page (`PersonRecordPage.tsx`), F-022 (`IssuePage.tsx`) | One new optional slot, `linkedSections`, on `RecordPageSlots`, drawn after `summarySections` on a person's Summary tab and on the issue page. F-045 registers its linked policy items there for `person` and `srih_issue`, no longer in `summarySections`. How `summarySections` merges is unchanged; no other feature's registration changes | FR-009; pr gate feedback 4, ruling 1 (reviewer's "CR-F045-05": that id is already F-034's row above, so this is numbered 14) | — |

## Requests to owners of human-owned files (drafts; not applied by F-045)

**OI-F045-SVC — Catalogue SYS-006 `acts_as`** (Catalogue owner; security lead). Proposed text to append:
"; a third service use with no user present: the policy watch read (F-045 FR-001), which reads CON-15, its own stored
watch items (only to match items across reads) and its own read position, and writes only watch items (public data:
publishing organisation, title, dates, status, source address) and its read position, with the change history the
store keeps for those writes. A source not on the approved list is refused before any call and logged only in the
job's operational log. It does not read or write receipts, receipt identifiers, people, issues, links or any other
hub record, and does not call CON-16 (NFR-SEC-A11)".
This is the final text (plan feedback 1, ruling 1). **Done**: recorded in the Catalogue on the base at commit 19ea4778f
and merged into this branch at 7c91569d4a; DEC-F045-P03-CON16 is in `governance/decisions/DECISIONS.md`.

**OI-02 — Catalogue SYS-023 `purpose`, SIM v1.5 §3.2 CON-16 row, `features.yml` F-045 description** (Catalogue owner;
product owner). Proposed reading for the texts: CON-16 "reads the receipt and status of a submission and the
consultation it answers"; consultations are read by CON-15 (F-037 Decision Q1). F-045 relies on the decision as built,
not on the texts.

**OI-04** (Catalogue owner; compliance owner): whether SYS-023 `data_classes` lists `general` for the receipt status.
No decision here.

**P-02 — glossary** (glossary owner): "watch item", "link suggestion", "watch link".
