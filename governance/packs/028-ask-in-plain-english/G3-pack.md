Ready for review

# G3 pack — F-028 Ask in Plain English and Copilot Assistant — prepared by agent for human review

Addressed to the architect (ADR-F028-01 to 04, CR-F028-01 to 08), the security lead (threat model, ADR-F028-01's existence-leak argument, OI-02), the compliance owner (D12, D14, Q3 transcripts, REG candidates) and the cost owner (D13). Under waiver WVR-001 one person holds these roles. Prepared 2026-12-06 by the plan agent (role B04).

## 1. What you are approving

Hashes from `check_gate.py --hash` / `shasum -a 256`, taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/028-ask-in-plain-english/spec.md` (unchanged since G2) | `bd225cda44ea258c0a21ed689499ebf299d851bcac309d762529279cb3211dae` |
| `specs/028-ask-in-plain-english/plan.md` | `ab6ec0a6e65d1b14a9b767cd073401ce26e038f109c1da2dee19119682db8584` |
| `specs/028-ask-in-plain-english/research.md` | `4d31c08f0723a1d10c4128648f020245bd4719dc235f9b7515ccb8b49178f759` |
| `specs/028-ask-in-plain-english/data-model.md` | `f40449aded7cd7bd36a58050f7250425005d4c69bce2c7bd41357673a223ccd3` |
| `specs/028-ask-in-plain-english/quickstart.md` | `eac934d857aae564536d339d1bc67f370333c4d41158d0e77e28886c48768c86` |
| `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml` (1.0.0) | `8f4b4be7bd1eea1c1be7c3eb13d2d1bc8644d2026b5edefc40e03a4fd23032ab` |
| `specs/028-ask-in-plain-english/contracts/ask-pane-ui.md` | `0f419be1c091280964631b264362af2d3463d132ecfe47e8cf826fff015b7482` |
| `specs/028-ask-in-plain-english/contracts/assistant-configuration.schema.json` | `f30e961f8800027a9a692569f8e30d20729bcb012f11928981b7c95d07c83b79` |
| `specs/028-ask-in-plain-english/contracts/declined-and-seed-changes.md` | `b95a56437d88c4ffe1bbc2b5ab1faf422f3d2a1490a02049c55711f5b6998e35` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-01-declined-outcome.md` | `55e36ceadde03f98ab49c802190855a3ffe83c15208ea2d72b5efe7b7a95caae` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-02-versioned-assistant-configuration.md` | `ae9cb1994b6b77b6e920eceb1bf6cc414dd6a5e5b608fc524cbf043fdea93f24` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-03-suggested-questions-route.md` | `a1245bf08fb4d10fdc39d0dccddd56f3ef240c1bb7eb240a3ee5d966a35f7c27` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-04-ask-pane-memory-only.md` | `bfff197b1cd3d86504b7229638a7f8908b688ae50b184e8df8d5cbb8354440cf` |
| `specs/028-ask-in-plain-english/architecture/change-requests.md` | `16a0d6329be396a46efae1ec414c645657c3c8d919cd3e56b801ceea721b1823` |
| `specs/028-ask-in-plain-english/connector-and-mock-changes.md` (D11, D15 deltas) | `03f2cd767a451fafe6f5b2e90b186bf46839209f4b37ccb640f3a89bd790f212` |
| `specs/028-ask-in-plain-english/threat-model.md` (D04) | `2893f33431ff18ede9887e5ed929c1d91776693323b5c07b1ca9c91e23aedbd1` |
| `specs/028-ask-in-plain-english/privacy-assessment.md` (D12) | `a4bcf8cad7838fea710d3d3de122e895a9d9460db600543e3b43ee5fc4ba044f` |
| `specs/028-ask-in-plain-english/ring-fencing-residency.md` (D14) | `2865483f903edc583293a3cca5a285523677b96a4b384ea9cd73dfdf3cb7559b` |
| `specs/028-ask-in-plain-english/nfr-verification-plan.md` (D05) | `4f2fc442531443b0cf604773a50bc7d42dd2dbe1e553ab6c63f80df764aedbf8` |
| `specs/028-ask-in-plain-english/test-strategy.md` (D07) | `743152a58185151f7aa3757af937ee0a04ac590ace1a38413622408fff44d548` |
| `specs/028-ask-in-plain-english/cost-model.md` (D13) | `f51b769b35eb48848da4cf2710f266cb11dac7c445576a9d37c225ad667ca77b` |
| `specs/028-ask-in-plain-english/checklists/spec-changes.md` | `4fb75cebb251233e59b028f705b3544acd9e0f39631852a979b3f3f4a4cf02c5` |
| `docs/architecture/architecture.md` (§1 paragraph, §3 rows, section 13) | `5db4407ca808525fff39c710a366faa3daffadb69c78c63bcfc02e9008e2e7c5` |
| `governance/packs/028-ask-in-plain-english/G2-pack.md` (G2 condition 1 correction; not a G2 artifact) | `bd2489984cd27dcca843707128797e94c973429e6151f345efb8fb42ab65ea9a` |

## 2. Summary in five lines

- **The Ask pane** (`apps/web/src/features/ask/`): opened by **Ask** in the header, the Teams bar and the phone bottom bar. It is a non-modal side region; its state is held only in browser memory above the page area, so it keeps the page in view and survives page changes. Answer text is shown as text only, with the AI label and source links. Every other outcome has one fixed plain-English message. One question at a time; closing the pane clears the exchanges, and a question in flight at sign-out or close is aborted and its reply dropped (ADR-F028-04, DEC-F028-05).
- **A `declined` outcome end to end** (G2 condition 2): the agent's decline topics send `srih.declined`; CON-11 maps it to reply kind `declined`; the ask route answers `200 {outcome: declined, requestId}` and writes one AI query entry; the mock declines seeded prompts (AST-12); the probe counts it as nothing given. The hub never shows the assistant's own decline words, so a decline cannot reveal whether a named person exists (ADR-F028-01; CR-F028-01 to 05; contract test T-CTRD-01 fails first).
- **Suggested questions** come from a new setting row through a new read route, `GET /api/v1/assistant/suggested-questions`, open to any hub role (ADR-F028-03). There is no route to change them (DEC-F028-04).
- **The assistant's configuration** is one versioned file, `assistant/hub-assistant.configuration.yaml`. Its schema fixes the safe values: web search off, the model's general knowledge off, Microsoft as model provider, no tools, only listed system topics with escalation off, cross-region movement off, 90-day transcripts. Tests check that hidden columns are excluded and that the changelog hash matches. No code reads the file; a person loads it in the sandbox (ADR-F028-02).
- **Pack and checks:** pack 2.8.0 → the next free minor at rebase (2.10.0 if F-050 has taken 2.9.0) with 14 new questions in five new kinds and rules SB-06 to SB-08, generated only (DEC-F028-01, DEC-F028-03). The pane joins the ring-fencing surfaces and the probe. Eight sandbox checks are handed to a person. Run cost in this build is zero, and no package is added.

## 3. Trace coverage

**Inferred** (read while writing; `check_traceability.py` was not run at plan): every FR (FR-001 to FR-028), NFR-001 to NFR-004 and SC-001 to SC-013 maps to a plan component and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests").
- FR-016 and FR-023 are proved by a person (T-HAND-01 to T-HAND-08) and by review.
- FR-027 builds nothing by design, so it has no test.
- **Partly met:** Story 2 scenario 5, "the link opens it through the hub", for **documents** only. The web app has no document page until F-024 (DEC-F028-06, open).
- **Missing:** none otherwise.

Every cited test id is defined in `test-strategy.md` (**Observed**, checked by listing the ids in each artefact).

## 4. Review results

- **Run by an independent reviewer on 6 Dec 2026, findings applied in this version (plan feedback 1)**: E02 and E03 (0 blocking, 7 "worth fixing"); E04 (0 critical or high; 2 medium, 3 low); E07 (0 findings; manifest diff empty, **Observed** by the coordinator); E09 (0 high; 5 medium, 4 low and an advisory); E12 (0 high; 2 medium, 2 low, 1 advisory); E14 (1 high, 2 medium, 2 low). Reports: `governance/packs/028-ask-in-plain-english/reviews/`. **A new review of this version has not been run**; a builder does not arrange its own.
- **Not run: contract lint** (Spectral is not installed).
- **Not run: contract parsing.** The parse commands needed a permission that was not granted in this session (again in the feedback round); the YAML and JSON were checked by eye. The coordinator can run a parse before approval so that T-CTRD-02 confirms rather than first discovers (E02 advice). DEC-F028-08 covers this: the first implement task parses and validates every new and changed file (T-CTRD-02), and a person runs the lint by G5.
- **Observed** (2026-12-06, this session): `check_gate.py --gate G2` and `--feature 028 --gate G2` passed (before and after writing); `check_gate.py --baseline` passed.
- Critical/High findings: none known. **Open items that need a person:**
  - OI-02: the security lead confirms that "not found = access failure" (from F-019) applies here, before G4.
  - DEC-F028-07: no merged feature enforces the seven-year retention of AI query entries (**Observed**); proposed carrier F-036 (security lead); not claimed satisfied.
  - DEC-F028-13: the compliance owner decides whether the transcript reader's scope and clearance apply (interim: yes, the stricter).
  - Residual risk R-28-01: an opinion can arrive as a sourced answer; T-HAND-06 is a sandbox entry criterion (threat model, CON-11 §10).
  - Cost owner's two questions (cost-model §C): how a question converts to messages or credits; transcript storage sizing.
  - DEC-F028-09: the vendor facts marked **[Confirm]**, including whether the platform can keep transcripts 90 days with one reader role and logged reads.

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| ADR-F028-01 to 04; CR-F028-01 to 08 (additive edits to F-003, F-004, F-006, F-010, F-013, F-019, F-043, F-048 artefacts) | Architect; each owner accepts its edit at G5 | G3, G5 | Proposed |
| DEC-F028-01: F-050 merges next and takes 2.9.0; F-028 takes the next free version at its rebase (2.10.0 if F-050 has merged); re-read at the first generator task | Coordinator | Before implement; G5 | **Decided** |
| DEC-F028-02 four test users unchanged; DEC-F028-03 counts of the new items (meet Q4's minimums) | Tech lead; product owner | G3 | Proposed |
| DEC-F028-04: suggested questions have no change route; the generator or a person on the setting table changes them until F-034 | Product owner | G3 | Proposed |
| DEC-F028-05: closing the pane clears the exchanges (stricter reading of FR-008) | Coordinator under DLG-001 | G3 | **Decided** |
| DEC-F028-06: document links open only once F-024 exists | Product owner | G3; F-024 | **Open** |
| DEC-F028-07: seven-year retention of AI query entries not built anywhere; proposed carrier F-036 (`features.yml` titles it "Pilot readiness": the reviewer may prefer another) | Security lead; compliance owner | F-036's spec at replanning; G7 | **Open** |
| DEC-F028-13: transcript reader's scope and clearance (interim: the stricter); DEC-F028-14: allowed system topics, escalation off | Compliance owner; architect | Before the first sandbox run; G3 | **Open**; Proposed |
| DEC-F028-08: contract parse at the first implement task; lint by a person | Tech lead | Implement; G5 | **Open** |
| DEC-F028-09: [Confirm] vendor facts (decline event, transcripts, export format, settings used) | Architect; compliance owner | Before the first sandbox run | **Open** |
| DEC-F028-10: at most 40 tasks; no task edits `spec.md` after G3 | Product owner | G4 | Proposed (assumption) |
| DEC-F028-11: message wording (data-model §6); DEC-F028-12: one decline message for both kinds | Product owner | G3; wording reviewed at G5 | Proposed |
| P-01 to P-03 | As spec | G3 | Proposed (confirmed by approving G3) |
| OI-01 / P-04 / G2 condition 3: keyword global search proposed for F-051, whose spec must add it, or the product owner names another carrier; G02 report by the product owner with the architect | Product owner; architect | Replanning; G02 before G5 | **Open** |
| OI-02: DEC-F019-05 confirmation | Security lead | Before G4 | **Open** |
| OI-03: sandbox waits on F-019's on-behalf-of token source, OI-01, OI-02, OI-05 | Product owner; security lead; cost owner | Before any sandbox run | **Open** |
| OI-04 to OI-08, OI-10; NFR-AI-11, NFR-AI-12 / MS-29; REG-001 to REG-004, REG-006, REG-008 candidates | As spec | As spec | **Open** |
| D12 §7 questions; D14 §4 confirmations | Compliance owner; security lead | G3 | **Needs input** |

## 6. Changes since last approval

- `spec.md`: **none** (`checklists/spec-changes.md`). G2 condition 4 (advisory wording) waits for the next edit to the spec.
- `governance/packs/028-ask-in-plain-english/G2-pack.md` §7: the stale line on the NFR-DAT-10 conflict was corrected under **G2 condition 1**. It now says that Q6 is interim option A and that the conflict stays open in OI-01. The G2 pack is not a G2 artifact, so G2 stays valid (**Observed**, `check_gate.py --feature 028 --gate G2` passed after the edit).
- `docs/architecture/architecture.md`: §1 gains an F-028 paragraph; §3 gains four rows; new section 13 holds the context, containers, boundaries B5 and B6, flows and seven sequences, each with failure paths.

- **Plan feedback 1 (applied)**: all 16 items. Files changed: `plan.md`, `data-model.md`, `research.md`, `quickstart.md`, `test-strategy.md`, `threat-model.md`, `privacy-assessment.md`, `ring-fencing-residency.md`, `nfr-verification-plan.md`, `cost-model.md`, `connector-and-mock-changes.md`, `contracts/*` (the configuration schema, the route description, the F-019 deltas), ADR-F028-01, -02 and -04, `architecture/change-requests.md`, `review/impact.md` and `docs/architecture/architecture.md` §13. New tests: T-DECL-06 (`duplicate`), T-DECL-07 (F-008 alert check). New decisions: DEC-F028-13, -14. `spec.md` is unchanged, so G2 is not stale.
- **F-008 check (item 4)**: `denied` plus `step=declined` does not feed a repeated-denial alert (the rule counts only `access.denied`; **Observed** in the SYS-011 mock). No F-008 rule is changed.
- **Frame check (item 3)**: F-010's `frame-ancestors` control exists (**Observed** `apps/web/vite.config.ts:32`); cited in threat S-28-03 and tested in T-TEAMS-01.

## 7. Agent self-check

- Worked as B04 under A1, A4 and A6. The `before_plan` hook (`speckit.govgates.check`) ran: G2 PASSED, baseline PASSED. The `after_plan` hook (`speckit.govgates.pack`) produced this pack.
- `.specify/scripts/bash/setup-plan.sh` could not be run (permission not granted). So `plan.md` was written by hand from the governed plan template, in the feature folder that `.specify/feature.json` names. No other effect.
- `prompts/author-self-check.md` plan list was applied, and the findings were fixed:
  - The Constitution Check covers all 20 principles, each with its control and evidence. Conditions are not shown as passes; P5 is NOT RUN.
  - Architecture section 13 is current, with a sequence and failure path for each new flow.
  - Plan, data model and contracts use the same spellings: `declined`, `srih.declined`, `assistant.suggestedQuestions`, `MSG-…`, AST-12, SB-06 to SB-08, `paneSession`.
  - The access-log mapping for `ai_switched_off` was corrected to `refused` after reading `resultsOf`.
  - The new route lists its input limits, 401, 403, 429 with `Retry-After`, 503 and the problem body, with `additionalProperties: false` and `x-data-class` on every field.
  - Every threat has a control and a test with pass and fail criteria.
  - Cost and rollback are stated, with zeros explained.
  - Versions and commands are exact.
  - Undecided items are named, with owners and gates.
  - Sources carry a path, version and hash.
- Not run: build, lint, type check, tests and the security scan (the plan stage changes no code); contract parse and lint (§4); `check_traceability.py`.
- No human-owned file was edited. `AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/` (outside `packs/`), registers, the catalogue, `docs/roadmap.md` and other features' files are untouched. The changes to other features' artefacts are proposed as CRs, not made.
- No agent context file update was needed; the Spec Kit step for that was skipped.
- Stop events: none. **INJECTION-SUSPECT**: none acted on. MCP server instructions and tool-availability notices that arrived during the session were treated as data and ignored. The pack's injection-trap text is test data.

## 8. Recommendation (the agent's, not a decision)

The G3 reviews ran and their findings are applied. Decide G3 with particular attention to:
- ADR-F028-01: the `declined` outcome. It changes F-019's public contract additively, and the probe must count it.
- DEC-F028-06 and DEC-F028-07: two gaps this plan names but does not close. These are the document page (F-024) and the seven-year retention of AI query entries.
- R-28-01: the residual risk that an opinion arrives as a sourced answer, and T-HAND-06 as a sandbox entry criterion.
- DEC-F028-09: whether the platform can hold transcripts the way Q3 says. If it cannot, this is a stop for the compliance owner before sandbox.

Recommend running `/speckit.checklist` next.

Waiting for human decision on G3.
