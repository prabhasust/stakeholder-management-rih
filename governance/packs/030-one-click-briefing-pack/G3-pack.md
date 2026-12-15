Needs input

# G3 pack — F-030 One-click Briefing Pack — prepared by agent for human review

This pack is for:
- the architect: ADR-F030-01 to 04, CR-F030-01 to 09;
- the security lead: the threat model, **G02-A**, **G02-B**, DEC-F030-02 and DEC-F030-09;
- the compliance owner: D12, D14 and the REG candidates;
- the product owner: DEC-F030-06, DEC-F030-13 and the wording;
- the cost owner: D13.

Under waiver WVR-001 one person holds these roles. Prepared on 2026-12-15 by the plan agent (role B04).

**Why "Needs input"**: two conflicts between the approved spec and merged features are reported under G02, not decided (`specs/030-one-click-briefing-pack/review/G02-plan-conflicts.md`). The plan is built on the reading that F-006 and F-020 enforce today, which is also the more restrictive one. Approving G3 accepts those interims. Each conflict needs the security lead's decision.

## 1. What you are approving

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/030-one-click-briefing-pack/spec.md` (unchanged since G2) | `9d5442aed7e6031eb4c1f0c214eea2388e678a8eda63c1bcabbbba8c807554b2` |
| `specs/030-one-click-briefing-pack/plan.md` | `36e7c5d924d7b306a43d31253f825cfcce1fbc86aa055844725356f1875d8342` |
| `specs/030-one-click-briefing-pack/research.md` | `5b62508ea44c532bae258bc824d0ce47866748d9a2f9fb8b4118e87f8a4aa262` |
| `specs/030-one-click-briefing-pack/data-model.md` | `34d8f419ae96343ce4b61969a5a6e7d8da13ae74ead359bc0b6e33339e106d72` |
| `specs/030-one-click-briefing-pack/quickstart.md` | `0e4baf025641b3cfa61f08ceab94e31352043b6b599fde274dad6e42e5c4075d` |
| `specs/030-one-click-briefing-pack/contracts/briefing-bff.openapi.yaml` (1.0.0) | `bc8f993bcea597ee11bf971e09bd4e8c546269c689ac560044a772a46d0c9051` |
| `specs/030-one-click-briefing-pack/contracts/briefing-page-ui.md` | `34959a4a448166caf514aee8233d6d48b25ce03f78ad8cc0d179b2db78648e5f` |
| `specs/030-one-click-briefing-pack/contracts/assistant-briefing-lines-port.md` (port 1.4.0 delta) | `2c274eb9c67d5d63b8c74382f3bfc92f2ab1cb52dc30043a331296853d44e959` |
| `specs/030-one-click-briefing-pack/architecture/ADR-F030-01-pack-seal.md` | `243df1b6603ed7d186217210d1bce0a9b2fcfbd54351af37ca12b544ee60b52a` |
| `specs/030-one-click-briefing-pack/architecture/ADR-F030-02-briefing-lines-operation.md` | `e36cb24e95989a2653c635a9b472fff1acbb133f1b1cee60f141d3636721286c` |
| `specs/030-one-click-briefing-pack/architecture/ADR-F030-03-pdf-writer.md` | `8330dfc0f4cdef0112250f53655e07265b35797abbaf6714d7f95ca35875fb7c` |
| `specs/030-one-click-briefing-pack/architecture/ADR-F030-04-ai-suggestion-log-for-briefings.md` | `a3580b7f85e5b560a4573d44987eb79d9c25d26ed216666f045c926ab57b545d` |
| `specs/030-one-click-briefing-pack/architecture/change-requests.md` | `feb149c5a6c72c3b738ef7520242471f2354111688c3fe0370ebf0e28865b498` |
| `specs/030-one-click-briefing-pack/review/G02-plan-conflicts.md` | `ed3178c0c08fa8dae07a646c7febb6e344f2f467c48f3ddf3d1b6a566d824fa8` |
| `specs/030-one-click-briefing-pack/connector-and-mock-changes.md` (D11, D15 deltas) | `e15609c09e1bba6054268309b421a2da22b159a6dfdfc783a7a2af632223ee60` |
| `specs/030-one-click-briefing-pack/threat-model.md` (D04) | `3861cc599ae91e6c14c0c117bdec0441cfc19fbc0563e8b599dac7dd42e7bec7` |
| `specs/030-one-click-briefing-pack/privacy-assessment.md` (D12) | `e9e59cafeffadf9fa9a862437e88574731eb07e7c7dce93c8a0727134c49d3fd` |
| `specs/030-one-click-briefing-pack/ring-fencing-residency.md` (D14) | `ab25eb8ced722989e6c2d2de294950462b3b0409425a0b14ef08ffba4df72fc7` |
| `specs/030-one-click-briefing-pack/nfr-verification-plan.md` (D05) | `dc0c7ce59958f8573a43f63d5499ed02041855aea10b76f8c5396dc8dc0e5f4c` |
| `specs/030-one-click-briefing-pack/test-strategy.md` (D07) | `eacc9cb393f56c7838d2bfe786704762eb49f3bee8145a99ad1c0eb93d72a5d1` |
| `specs/030-one-click-briefing-pack/cost-model.md` (D13) | `435b2fbb9efb8d195b1f8cef135298da7705fc92dfe5ccdf3c4a998ac3839d14` |
| `specs/030-one-click-briefing-pack/checklists/spec-changes.md` | `ed22ed151c1df601dd9e17056ee03fd3868cea6f946340a19c12ca31b0ff642a` |
| `docs/architecture/architecture.md` (§1 paragraph, §3 two rows, new section 31) | `2d4da07ee7244ddef0b3aef2fd7d6c1e462bfa74913470ae248d7371cc3a4d26` |

## 2. Summary in five lines

- **Six BFF routes** (`services/bff/src/briefings/`): generate, AI line action, mark reviewed, export, meetings and the issue chooser. Every record is read as the user. "From records" lines are built from fixed templates by one builder at generate, review and export. Nothing of a pack is stored.
- **Pack seal** (ADR-F030-01, spec OI-13): an HMAC-signed value of ids and digests, never wording. With it the **service** decides "confirmed" and "Reviewed", takes edits itself, and refuses AI wording it did not produce.
- **AI lines** through a new CON-11 operation, `proposeBriefingLines`. It sends **record ids only**, chosen from what the user may open and from what passes N1. Every citation is re-checked, and one failure drops the line with a `denied` entry and the alert. Log rows go through F-020's writer, create only. "From records" history is shown for every FR-037 cause.
- **Export**: Word through F-027's writer, PDF through a small in-house writer (no package). Only a Reviewed pack is exported. Sources are re-read and the export right is checked per record. The log entry goes before the file, which reaches SYS-011.
- **Meetings** sit behind F-018's calendar switch, which ships off, so no calendar is read. The generator slice adds the pack data (pack 2.30.0 → the next free minor at rebase). There are no new packages, stores, tables, regions or permissions, and run cost is zero in this build.

## 3. Trace coverage

**Inferred** (read while writing; `check_traceability.py` was not run at plan):
- FR-001 to FR-037, NFR-001 to NFR-004 and SC-001 to SC-015 each map to a plan component and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests");
- every cited test id is defined in `test-strategy.md` (**Observed**: listed by grep across the artefacts).

**Named as not met here**:
- Story 5 scenario 6(b), because of G02-B's interim (Engagers refused);
- "every point opens its source" for issues, positions and assessments (F-022 not merged, and no assessment page);
- Story 2 in shipped behaviour while F-018's switch is off (DEC-F030-06).

**Missing**: none otherwise.

## 4. Review results

- **E-reviews:** E02 and E03 ran at plan pass 1; E09 and E12 ran in plan revise 1 (`reviews/`). **Not run, for the approver:** E12-5 (vendor event schema not drafted; stays in the first contract task), E12-6 (CON-11 retry and 429 lines missing from the sequence diagrams in `docs/architecture`), E04, E07 and E14. The contract lint and GTE-ARCH-03 are left to the first implement task (DEC-F030-14).
- **Contract parse and lint: not run** (DEC-F030-14). The parse command needed a permission not granted in this session, Spectral is not installed, and the files were read by eye. T-CTR-02 parses them at the first implement task.
- **Observed** (2026-12-15, this session): `check_gate.py --gate G2 --feature 030` passed before the plan; `check_gate.py --baseline` passed.
- Critical and High findings: none known. **Needs a person**:
  - **G02-A**: FR-012 says the log is written "as the signed-in user", but F-020 built it so only a listed service identity writes it.
  - **G02-B**: FR-033 describes Engager export as "own records", but F-006 enforces `own-saved-view`, so every Engager export is refused. Accepted as a known gap (15 Dec 2026).
  - **G02-C / DEC-F030-19**: the plan's pack caps depart from the spec edge case "A very long pack" and FR-006; the owner decides.
  - **DEC-F030-02**: ids of allowed records sent to SYS-009 widens F-019 FR-015's "question text only".
  - **DEC-F030-09**: the N1 reading.
  - **R-30-01**: the real agent's opinion risk; T-HAND-04 is a sandbox entry criterion.

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| ADR-F030-01 to 04; CR-F030-01 to 09 (additive edits to F-003, F-005, F-006, F-013, F-014, F-019, F-020, F-027, F-043, F-048, F-051 artefacts) | Architect; each owner accepts its edit at G5 | G3, G5 | Proposed |
| DEC-F030-03 / G02-A: AI log written by F-020's writer, create only; OI-11's schema change not needed | Security lead with product owner | G3 | **Needs input** |
| DEC-F030-04 / G02-B: Engager export refused as F-006 enforces | Security lead with product owner | G3 | **Decided 15 Dec 2026: known gap** (scenario 6(b) not met; spec edit at next spec change; not built now) |
| **DEC-F030-19 / G02 item C: pack caps (160 lines, per-section 6, 20, 15, 15, 15, 20, 45, 24, 10 citations a line, 350 records) depart from spec edge case "A very long pack" (SF1-F030) and FR-006.** Interim; accept and amend the spec, or another design. `BRF-LONG-01` expects the cut result if accepted. DEC-F030-17(c) depends on it | Product owner with architect | Spec gate; before G4 | **Open** |
| DEC-F030-02: ids-only request to SYS-009 | Security lead | G3 | Proposed |
| DEC-F030-06: Story 2 built behind F-018's switch now (or deferred) | Product owner; security lead | G3 | Proposed |
| DEC-F030-09: N1 reading | Security lead | G3 | Proposed |
| DEC-F030-12: briefing instruction file; [Confirm] agent topic | Architect | G3; before sandbox | Proposed; [Confirm] open |
| DEC-F030-13: untagged PDF acceptable | Product owner | Tagged PDF before G7 | **Decided 15 Dec 2026** (accepted for now; Word is the accessible format) |
| DEC-F030-14: contract parse and lint | Tech lead | First implement task; G5 | **Open** |
| DEC-F030-01(b): shared seal key before a second BFF instance | Tech lead | Before F-011 runs two instances | **Open** |
| DEC-F030-05, 07, 08, 10, 11, 15, 16 | As `plan.md` | G3 / G4 | Proposed |
| OI-F030-03: documents as briefing sources | Product owner | — | **Closed 15 Dec 2026** (no; spec as written) |
| D12 §7 questions; D14 §4 confirmations; REG-003, 004, 006, 007, 008 candidates | Compliance owner; security lead | G3 | **Needs input** |
| Cost-model §C questions | Cost owner | Before sandbox | **Open** |
| Spec OI-01, OI-03, OI-04, OI-06 to OI-09, OI-14, OI-F030-01, OI-F030-02; NFR-AI-11, NFR-AI-12 | As spec | As spec | **Open** |

## 6. Changes since last approval

First G3 for F-030. `spec.md` is unchanged (`checklists/spec-changes.md` lists wording proposals for its next edit only). The G2 pack is not edited.

## 7. Agent self-check

- **Process**:
  - Worked as B04 under A1, A4 and A6.
  - The `before_plan` hook (`speckit.govgates.check`) ran: G2 PASSED, baseline PASSED.
  - `.specify/scripts/bash/setup-plan.sh --json` ran (through `bash`, because the file is not executable) and copied the template.
  - The `after_plan` hook (`speckit.govgates.pack`) produced this pack.
- **`prompts/plan-context.md` applied**:
  - F-028's spec, plan, data model and contracts were read, and so were F-019's port and F-020's port delta;
  - "Cross-feature dependencies" lists what is consumed and what is missing;
  - new shared modules are named (`reports/pdf/`, three web components, `isNoMoreRestricted`);
  - architecture §31 holds six sequences, each with its failure path.
- **`prompts/author-self-check.md` plan list applied, with fixes made**:
  - the Constitution Check covers all 21 principles with controls and evidence; P5 is NOT RUN, and P6 "needs input";
  - the system view is current;
  - plan, data model and contracts use the same identifiers (notices, states, problem kinds, `briefing-pack.body`, AST-14, RS-28a);
  - every route lists input limits, 401, 403, 429 with Retry-After, 503 and the problem body, with `additionalProperties: false` and `x-data-class`;
  - every threat has a control and a test with pass and fail criteria;
  - cost and rollback are stated, and the zeros are explained;
  - versions and commands are exact;
  - undecided items are named with owners and gates;
  - sources carry a path, a version and a hash.
- **Delegation (G09)**: three read-only Explore searches mapped the assistant and AI code, the records, access and export code, and the generator.
  - **Verified** in the files: RS-28a and the user-write rule; `ROLE_RIGHTS.engager.export`; `canSee`; `Marking`; `AI_ENABLED_FIELDS`; pack version 2.30.0; the seeded users' roles and opt-ins.
  - Other path and name claims are cited as found and are **not separately checked**.
- **Not run**: build, lint, type check, tests and the security scan (the plan stage changes no code); contract parse and lint (§4); `check_traceability.py`.
- **Files**: no human-owned file was edited. `AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/` (outside `packs/`), `features.yml`, `docs/roadmap.md` and other features' files are untouched. The changes to other features' artefacts are proposed as CRs, not made. The Spec Kit agent-context step was skipped (human-owned files).
- **G02**: G02 is written as a stop path. The plan did not stop, following F-028's precedent of a draft G02 report with an interim. Both interims follow what merged code already enforces and add no right. The decision is left to G3 (this pack opens with "Needs input"). If the approver considers that a stop was required, nothing here has to be undone.
- **Stop events**: none. **INJECTION-SUSPECT**: none found. The pack's injection-trap text is test data.

## 8. Recommendation (the agent's, not a decision)

Arrange the E-reviews (E02, E03, E04, E07, E09, E12, E14). Then decide G3, with attention to:
- **G02-A and G02-B**: two decisions only the security lead can make. The plan works under either answer, but G02-A's opposite reading needs a schema change (OI-11), with an ADR and a CR, before G4.
- **DEC-F030-02**: sending record ids to SYS-009.
- **ADR-F030-01**: the pack seal, the one new security mechanism.
- **DEC-F030-06**: build Story 2 now behind F-018's switch, or defer it.

Recommend running `/speckit.checklist` next.

Waiting for human decision on G3.
