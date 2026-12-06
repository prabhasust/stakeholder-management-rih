Ready for review

# G3 pack — F-028 Ask in Plain English and Copilot Assistant — prepared by agent for human review

Addressed to the architect (ADR-F028-01 to 04, CR-F028-01 to 08), the security lead (threat model, ADR-F028-01's existence-leak argument, OI-02), the compliance owner (D12, D14, Q3 transcripts, REG candidates) and the cost owner (D13). Under waiver WVR-001 one person holds these roles. Prepared 2026-12-06 by the plan agent (role B04).

## 1. What you are approving

Hashes from `check_gate.py --hash` / `shasum -a 256`, taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/028-ask-in-plain-english/spec.md` (unchanged since G2) | `bd225cda44ea258c0a21ed689499ebf299d851bcac309d762529279cb3211dae` |
| `specs/028-ask-in-plain-english/plan.md` | `ee43afedb80706af97d97c445caa45a294c5ae6344ab4adf6f94fed3d0af051c` |
| `specs/028-ask-in-plain-english/research.md` | `4fd4b6da0308197aa8cb7df797ec1a2731fe94715653a6ef711284ddc4b870cc` |
| `specs/028-ask-in-plain-english/data-model.md` | `de29d0c6a6660103cccf2375b3d68a35d1c090f9ad1ba1bc894ac91b2dcbb4ef` |
| `specs/028-ask-in-plain-english/quickstart.md` | `eb8db8c9504478b57077876a29bf35f32a9ab1b58dabd30de95c8f735699aec8` |
| `specs/028-ask-in-plain-english/contracts/ask-pane-bff.openapi.yaml` (1.0.0) | `03e58f8232b59768fc289983f5fa32b6d6ed97c828963c368c64bccee23d9e7d` |
| `specs/028-ask-in-plain-english/contracts/ask-pane-ui.md` | `e9dd6b72a574bc32eab204ff177042a40982b9ebfa47c0413cbca64cc43d1c02` |
| `specs/028-ask-in-plain-english/contracts/assistant-configuration.schema.json` | `03e980bbdbabd6406651d997446bae532749c4ceef326d927ca6ee167e0ee558` |
| `specs/028-ask-in-plain-english/contracts/declined-and-seed-changes.md` | `04969ad9b35686c72d410c81715b84030b97c7b403afb939ae8c3006b6204cdc` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-01-declined-outcome.md` | `b9d502d8cef1d5bbcb61308673a0d28d45c7267ecf497df7751b23a098318cc7` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-02-versioned-assistant-configuration.md` | `ec37c7f98182049a68cb9e8d6408fda052196ada53196a0b82b131f44a03f8ba` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-03-suggested-questions-route.md` | `a1245bf08fb4d10fdc39d0dccddd56f3ef240c1bb7eb240a3ee5d966a35f7c27` |
| `specs/028-ask-in-plain-english/architecture/ADR-F028-04-ask-pane-memory-only.md` | `9013de6e7cf5ffd5cb22dd78ce9a3c9df2a7f961b5c03ddd2cbac3293792e97a` |
| `specs/028-ask-in-plain-english/architecture/change-requests.md` | `89733f0e221e0ef22c6d0ad6b08bf1088ea2ad62d0e7c2e76a162eab545d58f4` |
| `specs/028-ask-in-plain-english/connector-and-mock-changes.md` (D11, D15 deltas) | `16cd9c23041b6d3ef562c52ff7efc594e2bef79437b400407e43834e100bb90d` |
| `specs/028-ask-in-plain-english/threat-model.md` (D04) | `9d1b8f691f960b001a7e739a96f78a1bab29854b41d3ba51f9076bfdf97be4b0` |
| `specs/028-ask-in-plain-english/privacy-assessment.md` (D12) | `b5ac07cc60bd03e31f1834a87d74cc2e82c6f9fa71738700965cc95a4ca7f457` |
| `specs/028-ask-in-plain-english/ring-fencing-residency.md` (D14) | `cd83b0d19809cc797c37316a806ca7d28583892e62abc0d70f63c274fa316177` |
| `specs/028-ask-in-plain-english/nfr-verification-plan.md` (D05) | `895d2ff9622b138177135380ec5a74f7684d81aa7c38c6f849e69ea65498342e` |
| `specs/028-ask-in-plain-english/test-strategy.md` (D07) | `5769e767992164ffecd368bec59063380a1e1135fe5ccf0a3a3c2f25ef40a456` |
| `specs/028-ask-in-plain-english/cost-model.md` (D13) | `798167ffb52e57c4c39b4aa3651af61ff65ae277b01e56559a3a16b340411c52` |
| `specs/028-ask-in-plain-english/checklists/spec-changes.md` | `4fb75cebb251233e59b028f705b3544acd9e0f39631852a979b3f3f4a4cf02c5` |
| `docs/architecture/architecture.md` (§1 paragraph, §3 rows, section 13) | `32499b213583337d2bb7948b8ffbac35f37e27f9913bd9943ee07e11da0b255c` |
| `governance/packs/028-ask-in-plain-english/G2-pack.md` (G2 condition 1 correction; not a G2 artifact) | `bd2489984cd27dcca843707128797e94c973429e6151f345efb8fb42ab65ea9a` |

## 2. Summary in five lines

- **The Ask pane** (`apps/web/src/features/ask/`): opened by **Ask** in the header, the Teams bar and the phone bottom bar. It is a non-modal side region; its state is held only in browser memory above the page area, so it keeps the page in view and survives page changes. Answer text is shown as text only, with the AI label and source links. Every other outcome has one fixed plain-English message. One question at a time; a question in flight at sign-out is aborted and its reply dropped (ADR-F028-04).
- **A `declined` outcome end to end** (G2 condition 2): the agent's decline topics send `srih.declined`; CON-11 maps it to reply kind `declined`; the ask route answers `200 {outcome: declined, requestId}` and writes one AI query entry; the mock declines seeded prompts (AST-12); the probe counts it as nothing given. The hub never shows the assistant's own decline words, so a decline cannot reveal whether a named person exists (ADR-F028-01; CR-F028-01 to 05; contract test T-CTRD-01 fails first).
- **Suggested questions** come from a new setting row through a new read route, `GET /api/v1/assistant/suggested-questions`, open to any hub role (ADR-F028-03). There is no route to change them (DEC-F028-04).
- **The assistant's configuration** is one versioned file, `assistant/hub-assistant.configuration.yaml`. Its schema fixes the safe values: web search off, no tools, cross-region movement off, 90-day transcripts. Tests check that hidden columns are excluded and that the changelog hash matches. No code reads the file; a person loads it in the sandbox (ADR-F028-02).
- **Pack and checks:** pack 2.8.0 → 2.9.0 with 14 new questions in five new kinds and rules SB-06 to SB-08, generated only (DEC-F028-01, DEC-F028-03). The pane joins the ring-fencing surfaces and the probe. Eight sandbox checks are handed to a person. Run cost in this build is zero, and no package is added.

## 3. Trace coverage

**Inferred** (read while writing; `check_traceability.py` was not run at plan): every FR (FR-001 to FR-028), NFR-001 to NFR-004 and SC-001 to SC-013 maps to a plan component and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests").
- FR-016 and FR-023 are proved by a person (T-HAND-01 to T-HAND-08) and by review.
- FR-027 builds nothing by design, so it has no test.
- **Partly met:** Story 2 scenario 5, "the link opens it through the hub", for **documents** only. The web app has no document page until F-024 (DEC-F028-06, open).
- **Missing:** none otherwise.

Every cited test id is defined in `test-strategy.md` (**Observed**, checked by listing the ids in each artefact).

## 4. Review results

- **Not run** (a builder does not arrange its own review; the coordinator arranges them before G3 approval): E02, E03, E04, E07, E12, E14, and **E09** (the AI flag is Yes; the spec governance flags require E09 before G3).
- **Not run: contract lint** (Spectral is not installed).
- **Not run: contract parsing.** The parse commands needed a permission that was not granted in this session; the YAML and JSON were checked by eye. DEC-F028-08 covers this: the first implement task parses and validates every new and changed file (T-CTRD-02), and a person runs the lint by G5.
- **Observed** (2026-12-06, this session): `check_gate.py --gate G2` and `--feature 028 --gate G2` passed (before and after writing); `check_gate.py --baseline` passed.
- Critical/High findings: none known. **Open items that need a person:**
  - OI-02: the security lead confirms that "not found = access failure" (from F-019) applies here, before G4.
  - DEC-F028-07: no merged feature enforces the seven-year retention of AI query entries (**Observed**).
  - DEC-F028-09: the vendor facts marked **[Confirm]**, including whether the platform can keep transcripts 90 days with one reader role and logged reads.

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| ADR-F028-01 to 04; CR-F028-01 to 08 (additive edits to F-003, F-004, F-006, F-010, F-013, F-019, F-043, F-048 artefacts) | Architect; each owner accepts its edit at G5 | G3, G5 | Proposed |
| DEC-F028-01: pack 2.9.0, re-read at the first generator task; assigned at merge under DEC-F017-14 if another feature raised it first | Product owner (coordinator at merge) | Before implement; G5 | Proposed |
| DEC-F028-02 four test users unchanged; DEC-F028-03 counts of the new items (meet Q4's minimums) | Tech lead; product owner | G3 | Proposed |
| DEC-F028-04: suggested questions have no change route; the generator or a person on the setting table changes them until F-034 | Product owner | G3 | Proposed |
| DEC-F028-05 (A-T2): closing the pane keeps the exchanges until reload or sign-out (alternative: "closing clears") | Product owner | G3 | Proposed (assumption) |
| DEC-F028-06: document links open only once F-024 exists | Product owner | G3; F-024 | **Open** |
| DEC-F028-07: seven-year retention of AI query entries not built anywhere; name a carrier | Security lead; compliance owner | G7 | **Open** |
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

Have the coordinator run E09 and E12 (and the other G3 reviews) on this plan first. Then decide G3, with particular attention to:
- ADR-F028-01: the `declined` outcome. It changes F-019's public contract additively, and the probe must count it.
- DEC-F028-06 and DEC-F028-07: two gaps this plan names but does not close. These are the document page (F-024) and the seven-year retention of AI query entries.
- DEC-F028-05: whether closing the pane should also clear it.
- DEC-F028-09: whether the platform can hold transcripts the way Q3 says. If it cannot, this is a stop for the compliance owner before sandbox.

Recommend running `/speckit.checklist` next.

Waiting for human decision on G3.
