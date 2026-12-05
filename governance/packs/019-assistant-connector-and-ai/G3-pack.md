Ready for review

# G3 pack — F-019 Assistant connector and AI controls — prepared by agent for human review (revision 2, after plan feedback 1)

Addressed to the architect (ADRs, CRs, IA-07 deviation), the security lead (DEC-F019-04, DEC-F019-05 / Decision PF1, threat model including S-03, T-OBO-01, E09), the compliance owner (D12, D14) and the cost owner (D13, OI-05). Under waiver WVR-001 one person holds these roles. Prepared 2026-12-05 by the plan agent (role B04); revised the same day to apply `specs/019-assistant-connector-and-ai/review/plan-feedback-1.md`.

## 1. What you are approving

Hashes from `shasum -a 256`, taken after the last edit to each file in this revision.

| File | SHA-256 |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` (re-approval: changed after G2, see §6) | `d9fd3a3093169401e8af1e6afe2f9927c44d1174a8c42e23891f545aff4d78c8` |
| `specs/019-assistant-connector-and-ai/plan.md` | `1be9a72708550410d4533c8f018b2d0264a87bdabc86963033ca85058dd899ab` |
| `specs/019-assistant-connector-and-ai/research.md` | `1ebda2477a520ec854ec5abb6eddb85222251ba48592e6daa5dc4cb172f19748` |
| `specs/019-assistant-connector-and-ai/data-model.md` | `9c39710aff77ab75dac0eb93b68468fd561539649486bd00b01c1a272aa0c1c8` |
| `specs/019-assistant-connector-and-ai/quickstart.md` | `2b0c5e7698ffb2dd0a4536d3798d109ed38d68fe3f8fa8377e3432f4879e8aa0` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | `01b43b39171e2ac830cfe3196ea654f21103dfc2d6c6db9228b992abc0816b90` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | `7f2e26e4c34284fd8090cb0038e7b17153dc24e674b1a041940defe1860c8caa` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | `bf56d10f8bae1dab39a15ddddc567919d607069a12a1b72f24d665b125a4c51c` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` | `f55a530c4606dd72118bc7aa627a653017e64c6562217d7de6c12d4908fb8e3c` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` | `4b214da170a54ef031d84df426da90cd4da71bf54de7ede97681a36fdcac5cdd` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-01-assistant-conversation-interface.md` | `7499f1a9d5156f52104ebb489d4995ac3cb43e336928fd21ed2024e77ec6abd6` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-02-hub-source-check-withholds-whole-answer.md` | `5278c21bf421a9a85cd50ce9ff8eac5c6eef4399555fd6de8de1199297af50fa` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-03-synchronous-question-no-queue.md` | `4716195102da17bfd221d49aebf3aeec80963b4ed6695aba6d2139137dad8ed6` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-04-ai-query-entry.md` | `50e4454bec8f960bb868292dc69c4d4f8e7051eabad77f234073072dcaf7d9a4` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-05-write-refusal-event-and-dropped-actions.md` | `9bc3e58b685e0ad6f2006c87937f3c03cf99e8e057a9ec51182ae729f6fe58ae` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | `a528ee34e31a5038174c94a371b583bb1b01c627bb13d33b37b6868608c9ffec` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` (D11) | `1511f409397054eab5cc1e354ad7e7695f006e7cfc579955b1769ed5977667be` |
| `specs/019-assistant-connector-and-ai/mock-specification.md` (D15) | `a18575ef1f81ee608042216af298878609abee2451c2443af615c9cc94e734fe` |
| `specs/019-assistant-connector-and-ai/threat-model.md` (D04) | `032b2a4f964544adc6c67551a6ff810c3c3794829b103e4b35199d70d85e844a` |
| `specs/019-assistant-connector-and-ai/privacy-assessment.md` (D12) | `425e4b6d15f0b0448a715e79242479279e4ddc87d5fdd15f804af640f442aa0e` |
| `specs/019-assistant-connector-and-ai/ring-fencing-residency.md` (D14) | `73bc4c51a8cef1aa36d27d93accc2d2724dcea7a81f772557b7fb46d7d882d74` |
| `specs/019-assistant-connector-and-ai/nfr-verification-plan.md` (D05) | `7f2a8cba176617f6b23d1383c03a876dd7eb63cbb20f08b260157ea4ba8ac088` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` (D07) | `8fca41a8533a822915bdbf08e1817cc06e576f0307e4a5af1053f4f99ed5ccdf` |
| `specs/019-assistant-connector-and-ai/cost-model.md` (D13) | `759c9a73e6e84f899fa0646526d04062079eb0f24665c6a64cf5e273aae09eba` |
| `specs/019-assistant-connector-and-ai/checklists/spec-changes.md` | `a38cd696d5131705a8c5aad09a9e875c860bce38a12932d4083973f33b3b9dcf` |
| `specs/019-assistant-connector-and-ai/clarifications-pending.md` (A-12 row only) | `76d360c7a97f672d9c5ceda3185be040ce7f26e869a1d9f5ab1a40d2c30742c1` |
| `specs/019-assistant-connector-and-ai/review/impact.md` | `dd567f814e90622d35933d74980e4adedb4a26284b3e1e69ce9e393cdbd07211` |
| `docs/architecture/architecture.md` (§1, §3, §5 rows; section 10) | `898bc434afd025610cac88d3618eeefbf90e09da270914e93ffebe12f20582e3` |

## 2. Summary in five lines

- The plan builds CON-11 (`connectors/assistant/`): one operation, `askQuestion`, sent as the signed-in user over the Copilot Studio conversation interface. It starts one new conversation per question and keeps no store or cache. It uses one contract file, which the assistant mock (`mocks/assistant/`, port 3445, no model) also reads (ADR-F019-01).
- The BFF assistant module checks every cited source as the user with F-006's one decision. Any failure withholds the whole answer. A refused or not-found source (deleted or hidden) is an access failure and raises the alert (**Decision PF1**; the spec now says the same). An archived record the user may still open, or a draft, unconfirmed or non-hub source, does not (ADR-F019-02). Each question that passes sign-in and role checks writes one `ai.query` event and one `ai-query` access-log entry, neither holding any text (ADR-F019-04, DEC-F019-13). The assistant's own 401/403 becomes `200 ai_unavailable`.
- AI controls: the `ai.enabled` setting (fail closed) and AI Field Mode, Off or Suggest, set by the hub administrator only, for the seven A-06 capture fields only (DEC-F019-07, assumption). Auto is refused with `auto_not_available`. Write attempts are refused through an `srih.writeRefused` event, and every other action the assistant sends is dropped (ADR-F019-05).
- Seed: 65 questions (50 permission-pack), with answer parts and sources carrying their access fields. They are built from records by template, and the six-week answer is computed from the data. New FILTER-013 plant, with its marker held on the plant (CR-F019-03 plant shape); ACCESS-019 re-mapped to seeded hub users. Pack 2.5.0 → 2.6.0, with all 25 seeds re-derived.
- Four additive change requests on merged features' artefacts (CR-F019-01 to 04). One IA-07 deviation: the question is synchronous with no queue (ADR-F019-03). Nothing goes live. Sandbox stays blocked until OI-01, OI-02 and OI-05 close (A-11) and the security lead runs T-OBO-01, so run cost in this build is zero.

## 3. Trace coverage

**Inferred** (read while writing; the traceability script was not run): every active FR (FR-001 to FR-034, FR-020 withdrawn), NFR-001 to NFR-004 and SC-001 to SC-015 maps to a plan component and a named test (`plan.md` "Requirement-to-design map", `test-strategy.md` "Success criteria to tests"). SC-012 now maps to T-SCK-06 for the deleted record and deleted document. FR-011 is verified by review E12, not by a test. Out-of-scope IDs are as the spec's coverage table. **Missing**: none known.

## 4. Review results

- **Independent plan review** (`reviews/plan-review.md`, `3a5cde7d528b`): E02 Not ready (1 critical), E03 ready once the blocking item is settled. Plan feedback 1 decided the blocking item (PF1) and every worth-fixing item; all are applied (`plan.md` "Plan feedback 1" lists where).
- **Not run**: E09 (OWASP Top 10 for LLM applications) and E12 (connector specification). The coordinator runs both on this revised plan before approving G3 (plan feedback 1 item 8). E06 (readability and simplicity) not run. A builder does not arrange its own review.
- **Not run**: contract lint (Spectral not installed) and contract parsing (the parse command needed a permission that was not granted in this session either). DEC-F019-11: the first implement task parses and validates the four files, including the new `AnswerSource` rule (T-CTR-02); a person runs the lint by G5.
- **Observed** (2026-12-05, this revision): `check_gate.py --baseline` passed. `check_gate.py --gate G2` **STALE**: G2 passed before the spec was edited at this stage; it is now stale because `spec.md` changed (the G2 note and PF1, `checklists/spec-changes.md` rows 1 to 10). The spec is re-approved at G3. (The first revision of this pack said G2 passed without that qualification; corrected.)
- Critical/High findings: none open. The security lead confirms PF1 (DEC-F019-05) before G5 and runs T-OBO-01 before the first sandbox run.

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
| DEC-F019-06 limits (attempt 20 s / test 8 s, budget 28 s, 1 retry, breaker 5 / 30 s, ≤ 2,000 chars, ≤ 50 sources) | Architect | G3 | Proposed |
| DEC-F019-07 field modes only for the seven A-06 capture fields (assumption, most restrictive); DEC-F019-12 template-composed answers | Product owner | G3 | Proposed |
| DEC-F019-08 mock port 3445; DEC-F019-09 source links (document route from F-024) | Tech lead; architect | G3 | Proposed |
| DEC-F019-10 vendor facts marked [Confirm] | Architect (a person) | Before first sandbox run | **Open** |
| DEC-F019-11 contract parse (first implement task) and lint (G5) | Tech lead | Implement; G5 | **Open** |
| P-01 no text in mock status view; P-02 how 90%/30 s is measured | Tech lead | G3 | Proposed |
| E09, E12 independent reviews | Coordinator | Before G3 approval | **Not run** |
| OI-02 SYS-009 processing location; OI-05 spend cap; OI-09 cap carrier and the sandbox-evidence consequence (before F-019's G6) | Architect, security lead; product owner, cost owner | As spec | **Open** |
| OI-04, OI-06, OI-07, OI-08, OI-10; NFR-AI-11, NFR-AI-12 / MS-29 | As spec | As spec | **Open** |
| Cross-feature needs: F-028 (agent topic emitting `srih.writeRefused`; knowledge without hidden fields; render answer as text; alerts for sources deleted after indexing); F-024 (document route) | Product owner | Replanning | **Open** |

## 6. Changes since last approval

`spec.md` (`checklists/spec-changes.md`):
- Rows 1 to 4, the G2 approval note: FR-028 and FR-029 (hidden-field canaries), the Status line, Sources used.
- Rows 5 to 10, **Decision PF1**: FR-004, the deleted-or-archived edge case, Story 2 scenario 6, SC-012 and A-12 now say that a source not found as the user (deleted or hidden) is "denied" with the alert, and only an archived record the user may still open is "withheld – unapproved source" without it. Labels line and a Clarifications session for PF1 added.

No requirement was removed; the PF1 change is stricter (more alerts), not looser. `docs/architecture/architecture.md` §10 was revised (S1, S2, S3 failure paths; boundary 3).

## 7. Agent self-check

- The author self-check plan list was re-run after plan feedback 1 and its findings fixed:
  - The Constitution Check covers all 20 principles, each with its control and evidence; GTE-SEC-03 added under P6. N/A rows give their reason, and conditions are not passed.
  - Architecture section 10 has six sequences with failure paths, now including the assistant's 401/403, refusals before a valid question, and not-found documents.
  - Outcome, rule and field spellings are shared by the plan, data model and contracts (`ai_unavailable` row, AST-11, SCK-02 to SCK-04, `title`, AI-enabled field list).
  - Every BFF operation lists input limits, 401, 403, 429 and error bodies, and sets `additionalProperties: false`; `AnswerSource` requires its kind's identity fields.
  - The threat model has a control and a test per threat (S-03 by a named person), a boundary coverage line, and a privacy table.
  - Cost and rollback are stated, with zeros explained.
  - Undecided items are named, with owners and gates; nothing undecided is marked satisfied.
  - Sources carry a path, version and hash.
  - `checklists/requirements.md` items are all ticked; every spec change is in `checklists/spec-changes.md`.
- Not run: build, lint, type check, tests and security scan. The plan stage changes no code. Contract parsing was also not run (§4).
- No human-owned file was edited. `AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/` (outside `packs/`), registers, the catalogue and `docs/roadmap.md` are untouched.
- Stop events: none. **INJECTION-SUSPECT**: MCP server start-up instructions arrived in tool output during this session and were ignored as data. The pack's injection-trap text is test data.

## 8. Recommendation (the agent's, not a decision)

Run E09 and E12 on this revision, then decide G3, with particular attention to:
- The spec re-approval: `checklists/spec-changes.md` rows 5 to 10 (PF1).
- DEC-F019-07: field modes narrowed to the seven A-06 capture fields (an assumption under "most restrictive").
- ADR-F019-03: the IA-07 deviation.
- CR-F019-02, CR-F019-03 (now including the plant shape) and CR-F019-04, which change merged features' artefacts.
- DEC-F019-10 and DEC-F019-11: Copilot Studio interface details are unconfirmed, and the contracts are not yet parsed by a tool.

Waiting for human decision on G3.
