# Change requests raised by F-030's plan (for approval at G3)

**Ready for review (G3).** AGENTS.md says schema changes and public-interface changes need an ADR and a G3 change request. Constitution P3 says a change to a definition that a merged feature owns goes through a change request on that feature's artefact.

How these changes are made:
- every change below is **additive**: nothing existing is removed or renamed;
- each is made at the implement stage, in the task that needs it, after a test that fails against the current artefact;
- where the owning artefact has a version, the version is raised;
- the architect approves at G3, and each owning feature's code owner accepts the edit at G5.

| ID | Owning artefact (feature) | What changes | Why (ID) | Breaking? | ADR |
|---|---|---|---|---|---|
| CR-F030-01 | F-019 `contracts/assistant-port.md` 1.3.0 → 1.4.0, `assistant-copilot-studio.openapi.yaml` (vendor events), `connector-specification.md` (D11 §3, §5, §7, §9, §10, §12), `mock-specification.md` (D15), `connectors/assistant/port.ts`, `mapping.ts`, `assistant-connector.ts`; `mocks/assistant/rules.ts`, `server.ts`, `SPEC.md`, `description.ts`; F-019 `assistant-seed.schema.json` (optional `briefingLines[]`) | New operation `proposeBriefingLines`; events `srih.briefingLinesRequest`, `srih.briefingLines`; new reader `briefing-lines-reader.ts`; new instruction file `instructions/briefing-lines.md` 1.0.0; mock rule AST-14 and test-only `plantBriefingLines`; **F-019 FR-015's rule read for this operation as "identifiers of records the user may open, never content"** (security lead) | FR-010, FR-023, FR-024, FR-028; spec OI-02, OI-05 | No: a new operation and optional seed block; existing operations unchanged; T-OPS-01 updated to five operations | ADR-F030-02 |
| CR-F030-02 | F-019 `services/bff/src/assistant/ai-enabled-fields.ts` | `AI_ENABLED_FIELDS` gains `{table: "briefing-pack", column: "body"}`, default `suggest` | FR-023 | No: one more field; `readAiFieldMode` and the field-mode routes apply unchanged | — |
| CR-F030-03 | F-006 `packages/access-model/` | New pure function `isNoMoreRestricted(source, target)` beside `canSee` (`visibility.ts`), exported from the package index | FR-010, FR-012 (N1); research R-07 | No: an addition | ADR-F030-04 |
| CR-F030-04 | F-020 / F-005 `mocks/record-store/ai-suggestion-log-rule.ts` (RS-28a); F-020's real-store control description and T-SBX-03 hand-off item; `connectors/record-store/port.ts` `NewAiSuggestionRow` (optional `action` at create) | AI Suggestion rows may also target `person:<id>`, `organisation:<id>` and `issue:<id>` with field `briefing-pack.body`, an empty `suggestedValue`, and `action` set at create; scope and sensitivity are copied from the target as today; such rows can never be updated | FR-012; Decision SF1-F030 B4 | No: new target kinds; capture and role rows unchanged | ADR-F030-04 (**rests on G02-A**) |
| CR-F030-05 | F-014 `apps/web/src/shared/records/QuickLinkRow.tsx`; F-051 `packages/navigation-catalogue/navigation-catalogue.ts` | The "Brief me" path becomes `/briefings/for/<kind>/<id>` (`kind` = `person` or `organisation`); nav item `briefings` becomes `built: true` | FR-001 | No: the link drew nothing until a page was registered (**Observed** `QuickLinkRow.tsx:48`) | — |
| CR-F030-06 | F-027 `services/bff/src/reports/export-content.ts` | `Marking` gains `restricted` with words "Sensitivity: Ministerial – restricted"; `docxOf` and the new `pdfOf` read it | FR-035, NFR-SEC-D03 | No: a new value; F-027's reports never produce it | ADR-F030-03 |
| CR-F030-07 | F-004 / F-006 / F-013 `services/bff/src/server.ts` (route table, body limits); F-013 `scripts/local-system/served-contracts.ts`; `package.json` `generate:api-types` | Six briefing routes, with body limits 4,000 (generate), 70,000 (AI-line action, review) and 100,000 (export) characters (export was 600,000 in the first draft; changed by DEC-F030-17, worked out in data-model §6; over a limit the reply is 413 `too_large`); the started backend serves `briefing-bff.openapi.yaml`; the script generates `apps/web/src/features/briefings/briefing-types.ts` | FR-001 to FR-021, FE-04, P10 (served when started) | No: additions | ADR-F030-01 |
| CR-F030-08 | F-006 `tests/security/ring-fencing-surfaces.ts` and `tests/security/access-ring-fencing-pack.test.ts` (exact surface list); F-043 `mocks/ring-fence-probe/door-registry.ts` | Surfaces `briefing-page`, `briefing-export`, `briefing-meetings` (`builtBy: "F-030"`); probe doors `briefing-generate`, `briefing-export`, `briefing-issues` | FR-017, NFR-RF-01, NFR-RF-04 | No | — |
| CR-F030-09 | F-003 / F-048 `data/synthetic/config/pack.json`, `generate-pack.ts` (wiring, `STATIC_CONTENT_FILES`, `safetyTexts`), every seed; F-017 calendar seed builder (`sys-021`); F-019 `assistant-question-set.ts` (adds the `briefingLines` block to `sys-009`) | Pack 2.30.0 → the next free minor at rebase (DEC-F030-10); new briefing slice; all seeds re-derived; positions and versions for FR-030 generated in the new slice, with earlier position rows unchanged | FR-027 to FR-030, SYN-SEED-04 | No: a minor version; every mock's start-up test re-run (SIM-MCK-14) | — |

**Not changed:**
- the canonical model and every Dataverse table: no schema change, and OI-11 is not needed under ADR-F030-04;
- `srih_briefingpack` and `srih_briefingsource`: not written (FR-019);
- F-008's `security-event.ts`: the `ai.query`, `record.export` and `access.denied` types exist;
- the Graph permission register: no new scope; the calendar read is F-017's approved delegated scope, used by F-018's gateway;
- the integration catalogue: no new system;
- F-028's assistant configuration: unchanged (DEC-F030-12);
- F-018's calendar switch: reused, not changed.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | 1.2.0 (+ F-020 1.3.0 delta) | `00a9ffc391d1` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` | merged | `69f763748a0a` |
| `mocks/record-store/ai-suggestion-log-rule.ts` (observed only) | merged F-020 | `55630b77ae19` |
| `apps/web/src/shared/records/QuickLinkRow.tsx` (observed only) | merged | `28c8c1f4161b` |
| `services/bff/src/reports/export-content.ts` (observed only) | merged F-027 | `4af2d990a001` |
| `services/bff/src/assistant/ai-enabled-fields.ts` (observed only) | merged | `ceb2e22cdf56` |
| `packages/access-model/visibility.ts` (observed only) | merged | `a3c664693b83` |
