Ready for review

# G3 pack — F-019 Assistant connector and AI controls — prepared by agent for human review (revision 3, after plan feedback 2)

Addressed to the architect (ADRs, CRs, IA-07 deviation), the security lead (DEC-F019-04, DEC-F019-05 / Decision PF1, threat model including S-03 and A-08, T-OBO-01, T-SBX-00, E09), the compliance owner (D12, D14) and the cost owner (D13, OI-05). Under waiver WVR-001 one person holds these roles. Prepared 2026-12-05 by the plan agent (role B04); revised the same day to apply `review/plan-feedback-1.md`, then `review/plan-feedback-2.md` (**Decision PF2**: the E09 and E12 findings).

## 1. What you are approving

Hashes from `shasum -a 256`, taken after the last edit to each file in this revision.

| File | SHA-256 |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` (re-approval: changed after G2, see §6) | `8ab43460ad0d989bb2fe2a912fbd72736355d1da57309bd93f0eb3f8822bfd48` |
| `specs/019-assistant-connector-and-ai/plan.md` | `c208ad21735d89013fb58909ce7578db853b0321ba06a6cf66ac3e4eab284ecf` |
| `specs/019-assistant-connector-and-ai/research.md` | `544086049a120b9abd421e11f461da16ffc7812af6498bc9dc868cfb77b73eb7` |
| `specs/019-assistant-connector-and-ai/data-model.md` | `f6b9c6df9588256de52f0e1b722e8354fd2eb01755357975b217ba351fe05ce2` |
| `specs/019-assistant-connector-and-ai/quickstart.md` | `4bbf24c9b78f674ad5317ac23ccb5fc81516c784b8e391254feadbf80e184f48` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` (1.1.0) | `1433c853b74fba53b6c396d7f21be9b3fe72951ecde88d61a2f38f63c23c6674` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` (1.1.0) | `22444b03d7742632a1dd707f0c046e748d053a9d8100475b8d6c19dabe031d97` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` (1.1.0) | `f8200820f4e2f03ef509e1b8dcfd31ba6e683c985cb10b45f8da6ac65c921412` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` | `d9267f91c03abb0fa724c11f9b57fb5f88ebd99f8710b4cc4a82ad9aaee0da22` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` | `c6d877544afac62fac5aa7cb25a67710688225ce2e63312c7b1eccc6b05c7e4c` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-01-assistant-conversation-interface.md` | `7499f1a9d5156f52104ebb489d4995ac3cb43e336928fd21ed2024e77ec6abd6` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-02-hub-source-check-withholds-whole-answer.md` | `5278c21bf421a9a85cd50ce9ff8eac5c6eef4399555fd6de8de1199297af50fa` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-03-synchronous-question-no-queue.md` | `4716195102da17bfd221d49aebf3aeec80963b4ed6695aba6d2139137dad8ed6` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-04-ai-query-entry.md` | `50e4454bec8f960bb868292dc69c4d4f8e7051eabad77f234073072dcaf7d9a4` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-05-write-refusal-event-and-dropped-actions.md` | `9bc3e58b685e0ad6f2006c87937f3c03cf99e8e057a9ec51182ae729f6fe58ae` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | `a528ee34e31a5038174c94a371b583bb1b01c627bb13d33b37b6868608c9ffec` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` (D11) | `b78551a30b84a6f47531a0cda7eef1c9f615eac230984af2f735d48ef846b768` |
| `specs/019-assistant-connector-and-ai/mock-specification.md` (D15) | `146d85124394035acb1f8cc3c39f0c3e7bd3898eb4fd7978ba7541941bf8c747` |
| `specs/019-assistant-connector-and-ai/threat-model.md` (D04) | `1ad25fd4b19c7fa9a35c7612db40e7d13a4f7eee47f0f783bdd30b7ff5fa0db8` |
| `specs/019-assistant-connector-and-ai/privacy-assessment.md` (D12) | `425e4b6d15f0b0448a715e79242479279e4ddc87d5fdd15f804af640f442aa0e` |
| `specs/019-assistant-connector-and-ai/ring-fencing-residency.md` (D14) | `d700b054133992412122178fe415cea82d52a09535133e17e3c5e0933033279b` |
| `specs/019-assistant-connector-and-ai/nfr-verification-plan.md` (D05) | `7f2a8cba176617f6b23d1383c03a876dd7eb63cbb20f08b260157ea4ba8ac088` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` (D07) | `a6d5fe2e791603d88e2a27adfd2755a72ab790fef6b45d6cc102bbd501dfb055` |
| `specs/019-assistant-connector-and-ai/cost-model.md` (D13) | `759c9a73e6e84f899fa0646526d04062079eb0f24665c6a64cf5e273aae09eba` |
| `specs/019-assistant-connector-and-ai/checklists/spec-changes.md` | `6fd1ad7fc1014b7895c2d8205289e98d1c64e4a3598510e61e1b7d65b8a1e10b` |
| `specs/019-assistant-connector-and-ai/clarifications-pending.md` (A-12 row only) | `76d360c7a97f672d9c5ceda3185be040ce7f26e869a1d9f5ab1a40d2c30742c1` |
| `specs/019-assistant-connector-and-ai/review/impact.md` | `0c8302025db2c49e6f626be92efe5dc9d57bc126a0a1ccc9158543d2217749e5` |
| `docs/architecture/architecture.md` (§1, §3, §5 rows; section 10 with S7) | `1a8693300fdf8407efe2c3df265dff03fc6ca0732c940cf1acdf2bd0f2aaf5b7` |
| `governance/packs/019-assistant-connector-and-ai/reviews/E09-ai-feature-safety-review.md` (input, coordinator's) | `52ae4bad420f4f369e11e9601322bb598cd699a920a9cb74f57af3688b8fe4d7` |
| `governance/packs/019-assistant-connector-and-ai/reviews/E12-integration-connector-review.md` (input, coordinator's) | `ead73edf09d9445ab715839ddfcf95b0968bc4f84070883830c69f3ddf50aa5e` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (input, **Decision PF2**) | `1465d6ad0a497b12393bfd5a51a06d3f5d3e1b77a2ad565d462204480807328c` |

## 2. Summary in five lines

- The plan builds CON-11 (`connectors/assistant/`): one operation, `askQuestion`, sent as the signed-in user over the Copilot Studio conversation interface. It starts one new conversation per question and keeps no store or cache. It uses one contract file, which the assistant mock (`mocks/assistant/`, port 3445, no model) also reads (ADR-F019-01).
- The BFF assistant module checks every cited source as the user with F-006's one decision. Any failure withholds the whole answer. A refused or not-found source (deleted or hidden) is an access failure and raises the alert (**Decision PF1**; the spec now says the same). An archived record the user may still open, or a draft, unconfirmed or non-hub source, does not (ADR-F019-02). Each question that passes sign-in and role checks writes one `ai.query` event and one `ai-query` access-log entry, neither holding any text (ADR-F019-04, DEC-F019-13). The assistant's own 401/403 becomes `200 ai_unavailable`.
- AI controls: the `ai.enabled` setting (fail closed) and AI Field Mode, Off or Suggest, set by the hub administrator only, for the seven A-06 capture fields only (DEC-F019-07, assumption). Auto is refused with `auto_not_available`. Write attempts are refused through an `srih.writeRefused` event, and every other action the assistant sends is dropped (ADR-F019-05).
- Seed: 65 questions (50 permission-pack), with answer parts and sources carrying their access fields. They are built from records by template, and the six-week answer is computed from the data. New FILTER-013 plant, with its marker held on the plant (CR-F019-03 plant shape); ACCESS-019 re-mapped to seeded hub users. Pack 2.5.0 → 2.6.0, with all 25 seeds re-derived.
- Four additive change requests on merged features' artefacts (CR-F019-01 to 04). One IA-07 deviation: the question is synchronous with no queue (ADR-F019-03). Nothing goes live. Sandbox stays blocked until OI-01, OI-02 (now location **and** cross-region data movement off) and OI-05 close (A-11), and the security lead runs T-OBO-01 and T-SBX-00. So run cost in this build is zero.
- **Plan feedback 2** (`plan.md` "Plan feedback 2" lists where each item went):
  - Every contract field now has `x-data-class`, and the connector reads its filter map from the contract.
  - Only time-outs, 429, 502, 503 and 504 are retried; 404 and 500 are not.
  - The breaker counts only `timeout`, `unavailable` and `throttled`.
  - The BFF, not the connector, decides `no_sources_found`.
  - New sign-in sequence S7. New threat A-08 (the agent's own platform tools). New OI-11 for F-028.
  - New tests T-FLT-08 to T-FLT-11 and T-HDR-01; new person-run checks T-SBX-00, T-SBX-01 and T-WRT-03.

## 3. Trace coverage

**Inferred** (read while writing; the traceability script was not run): every active FR (FR-001 to FR-034, FR-020 withdrawn), NFR-001 to NFR-004 and SC-001 to SC-015 maps to a plan component and a named test (`plan.md` "Requirement-to-design map", `test-strategy.md` "Success criteria to tests"). SC-012 now maps to T-SCK-06 for the deleted record and deleted document. FR-009 now also maps to T-FLT-08 to T-FLT-11; FR-014, FR-015 and FR-023 to T-SBX-00 (by a person); FR-021 to T-WRT-03 (by a person). FR-011 is verified by review E12 (run 2026-12-05), not by a test. Out-of-scope IDs are as the spec's coverage table. **Missing**: none known.

## 4. Review results

- **Independent plan review**, E02 and E03 (`reviews/plan-review.md`):
  - Pass 1 (`3a5cde7d528b`) found 1 critical; plan feedback 1 decided it (PF1).
  - Pass 2 (`9882f1d85789`): 0 blocking. Both E02 and E03 are ready for decision.
  - Pass 2 noted, without raising it, that the SCK lead-in ("first failure withholds") could hide a later `denied`. Fixed in this revision: data-model §10.1 now checks every source, and T-SCK-04 puts an unapproved source before a refused one.
- **E12**, run by the coordinator (`reviews/E12-integration-connector-review.md`): 2 blocking (B1 data classes, B2 retries of 404 and 500) and W1 to W10. All decided by plan feedback 2 items 1 to 11 and applied.
- **E09**, run by the coordinator (`reviews/E09-ai-feature-safety-review.md`): 0 blocking. E09-01 to E09-08 decided by plan feedback 2 items 12 to 19 and applied; E09-08 needed no change.
- **Not run**:
  - E06 (readability and simplicity). A builder does not arrange its own review.
  - Contract lint (Spectral is not installed).
  - Contract parsing. The parse command needed a permission that was not granted in this session either; the YAML and JSON were checked by eye.
  - DEC-F019-11 covers this: the first implement task parses and validates the four files, including the `AnswerSource` rule (T-CTR-02) and `x-data-class` on every property (T-DCF-01 (b)). A person runs the lint by G5.
- **Observed** (2026-12-05, this revision):
  - `check_gate.py --baseline` passed.
  - `check_gate.py --gate G2` is **STALE**, because `spec.md` changed at this stage (`checklists/spec-changes.md` rows 1 to 13). This is expected: the spec is re-approved at G3.
- Critical/High findings: none open. Before G5, the security lead confirms PF1 (DEC-F019-05), weighing E09-08. Before the first sandbox run, the security lead runs T-OBO-01 and T-SBX-00.

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| ADR-F019-01 to 05; CR-F019-01 to 04 | Architect (security lead for 02, 04) | G3 | Proposed |
| IA-07 deviation (ADR-F019-03): synchronous question, no queue, because a queue would hold question text | Architect | G3 | Proposed |
| PF1 / DEC-F019-05: not found as the user = `denied` + alert; archived and openable = no alert; spec changed to match | Security lead (recorded by the coordinator) | G3; confirmed before G5 | **Decided**; confirmation open |
| DEC-F019-13: no AI query entry for 401, 403 and the BFF's own 429 | Product owner (plan feedback 1) | G3 | **Decided** |
| DEC-F019-14: ≤ 40 tasks; no task edits `spec.md` after G3 | Product owner (plan feedback 1) | G4 | **Decided** |
| DEC-F019-01 pack 2.6.0 (re-read base at T002) | Product owner | Before implement | Proposed |
| DEC-F019-02 four test users unchanged (A-13); DEC-F019-03 ACCESS-019 re-map and routing to SYS-004 (A-08) | Tech lead; security lead | G3 | Proposed |
| DEC-F019-04 delegated Power Platform permission for the register (OI-01); T-OBO-01 on-behalf-of check | Security lead; architect | Record before G3; approve and check before sandbox | **Open** |
| DEC-F019-06 limits (attempt 20 s / test 8 s, budget 28 s, 1 retry for time-outs, 429, 502, 503, 504 only, breaker 5 / 30 s counting timeout, unavailable, throttled only, per-user request limit, ≤ 2,000 chars, ≤ 50 sources) | Architect; retry and breaker sets by PF2 | G3 | Proposed (sets **Decided**, PF2) |
| PF2: plan feedback 2 items 1 to 19 (E12 and E09 findings) | Coordinator under DLG-001 | G3 | **Decided**, applied |
| DEC-F019-15 connection refused not retried; DEC-F019-16 vendor error `message`, `suggestedActions`, `attachments`, seed `records` and source `link` classed `restricted` | Architect; compliance owner | G3 | Proposed (assumptions, most restrictive) |
| OI-11 roadmap line: F-028 carries plain-text rendering, hidden fields out of knowledge sources, web search off, the write-refusal topic, no other agent tools, versioned prompts | Product owner | Next replanning; before F-028's spec gate | **Open** |
| Sandbox flags recorded with who set them and their record entries; T-SBX-00, T-SBX-01, T-WRT-03 | Security lead | Before the first sandbox run | **Open** |
| SYS-009 semantics mapping specification (none exists; data-model §9 is the only written mapping, CF-03) | Semantics owner | Before sandbox | **Open** |
| DEC-F019-07 field modes only for the seven A-06 capture fields (assumption, most restrictive); DEC-F019-12 template-composed answers | Product owner | G3 | Proposed |
| DEC-F019-08 mock port 3445; DEC-F019-09 source links (document route from F-024) | Tech lead; architect | G3 | Proposed |
| DEC-F019-10 vendor facts marked [Confirm] | Architect (a person) | Before first sandbox run | **Open** |
| DEC-F019-11 contract parse (first implement task) and lint (G5) | Tech lead | Implement; G5 | **Open** |
| P-01 no text in mock status view; P-02 how 90%/30 s is measured | Tech lead | G3 | Proposed |
| E09, E12 independent reviews | Coordinator | Before G3 approval | **Run** 2026-12-05; findings applied (PF2) |
| OI-02 SYS-009 processing location and cross-region data movement off; OI-05 spend cap; OI-09 cap carrier and the sandbox-evidence consequence (before F-019's G6) | Architect, security lead; product owner, cost owner | As spec | **Open** |
| OI-04, OI-06, OI-07, OI-08, OI-10; NFR-AI-11, NFR-AI-12 / MS-29 | As spec | As spec | **Open** |
| Cross-feature needs: F-028 (OI-11; alerts for sources deleted after indexing); F-024 (document route) | Product owner | Replanning | **Open** |

## 6. Changes since last approval

`spec.md` (`checklists/spec-changes.md`):
- Rows 1 to 4, the G2 approval note: FR-028 and FR-029 (hidden-field canaries), the Status line, Sources used.
- Rows 5 to 10, **Decision PF1**: FR-004, the deleted-or-archived edge case, Story 2 scenario 6, SC-012 and A-12 now say that a source not found as the user (deleted or hidden) is "denied" with the alert, and only an archived record the user may still open is "withheld – unapproved source" without it. Labels line and a Clarifications session for PF1 added.

- Rows 11 to 13, **Decision PF2**: OI-02 also requires a person to confirm that data movement across regions is off. New open item OI-11 (a roadmap line for F-028). The PF2 label, a Clarifications session and the source row were added.

No requirement, scenario or success criterion was removed or loosened. The PF1 change is stricter (more alerts), and the PF2 change adds a sandbox condition. `docs/architecture/architecture.md` §10 was revised:
- for PF1: S1, S2, S3 failure paths and boundary 3;
- for PF2: flows 2 and 3, S1, S5 and S6, and the new S7 sign-in sequence.

## 7. Agent self-check

- The author self-check plan list was re-run after plan feedback 2 and its findings fixed:
  - The Constitution Check covers all 20 principles, each with its control and evidence. P8 and P18 now cite the E09 and E12 runs. N/A rows give their reason, and conditions are not passed.
  - Architecture section 10 has seven sequences with failure paths. S7, the on-behalf-of sign-in, was added; it includes the exchange failure → `200 ai_unavailable`.
  - Plan, data model and contracts use the same spellings: `AssistantReply` kinds `message`, `no_message`, `write_refused`; `mapping.ts`; the `CON11_*` settings; the data classes.
  - Every BFF operation lists input limits, 401, 403, 429 and error bodies, and sets `additionalProperties: false`. Every field of both OpenAPI files and both JSON schemas carries `x-data-class`.
  - The threat model has a control and a test per threat (S-03, A-08, A-05 by named people), a boundary coverage line, and a privacy table. D-02 now cites T-LOG-03.
  - Cost and rollback are stated, with zeros explained.
  - Undecided items are named, with owners and gates; nothing undecided is marked satisfied.
  - Sources carry a path, version and hash.
  - `checklists/requirements.md` items are all ticked; every spec change is in `checklists/spec-changes.md`.
- Not run: build, lint, type check, tests and security scan. The plan stage changes no code. Contract parsing was also not run (§4).
- No human-owned file was edited. `AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/` (outside `packs/`), registers, the catalogue and `docs/roadmap.md` are untouched.
- Stop events: none. **INJECTION-SUSPECT**: none acted on. MCP server instructions arrived in tool output during this session and were ignored as data. The pack's injection-trap text is test data.

## 8. Recommendation (the agent's, not a decision)

Decide G3, with particular attention to:
- The spec re-approval: `checklists/spec-changes.md` rows 5 to 10 (PF1) and 11 to 13 (PF2).
- DEC-F019-15 and DEC-F019-16. These are the assumptions taken under PF2's "most restrictive" rule: connection refused is not retried, and some fields are classed `restricted`.
- `AssistantReply` now returns the vendor shape (`message`, `no_message`, `write_refused`), and `answer-view.ts` decides `no_sources_found`.
- DEC-F019-07: field modes narrowed to the seven A-06 capture fields (an assumption under "most restrictive").
- ADR-F019-03: the IA-07 deviation.
- CR-F019-02, CR-F019-03 (now including the plant shape) and CR-F019-04, which change merged features' artefacts.
- DEC-F019-10 and DEC-F019-11: Copilot Studio interface details are unconfirmed, and the contracts are not yet parsed by a tool.

Waiting for human decision on G3.
