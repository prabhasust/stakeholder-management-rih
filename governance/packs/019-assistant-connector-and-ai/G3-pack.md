Ready for review

# G3 pack — F-019 Assistant connector and AI controls — prepared by agent for human review

Addressed to the architect (ADRs, CRs, IA-07 deviation), the security lead (DEC-F019-04, DEC-F019-05, threat model, E09), the compliance owner (D12, D14) and the cost owner (D13, OI-05). Under waiver WVR-001 one person holds these roles. Prepared 2026-12-05 by the plan agent (role B04).

## 1. What you are approving

Hashes from `check_gate.py --hash` and `shasum -a 256`, taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` (re-approval: changed after G2, see §6) | `0f1ecf3d97a7e57aa085ef763e67d00608acb7d5a0fd91ab0ba0dc0c11748d8b` |
| `specs/019-assistant-connector-and-ai/plan.md` | `6081ebe63e586985a27f85dad0c72153ae509b2aa8ee32594795a87780b75091` |
| `specs/019-assistant-connector-and-ai/research.md` | `79f0931233f7cf9c3c8e3e91c1ee4242c4f429c297298520fbd57be8a1806667` |
| `specs/019-assistant-connector-and-ai/data-model.md` | `6d428f9b667d0e86048c5ad1d067bc9224cd1a17ec72fffe7787f1b753af76be` |
| `specs/019-assistant-connector-and-ai/quickstart.md` | `2b0c5e7698ffb2dd0a4536d3798d109ed38d68fe3f8fa8377e3432f4879e8aa0` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | `b487c6aabccdc79442310fdad70d128c9c7afa6f8811bb34c5e7df9395bcf819` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | `7f2e26e4c34284fd8090cb0038e7b17153dc24e674b1a041940defe1860c8caa` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | `353a4cf948ff606349092c34489eca14439a951170b59e1e6a246113b574180b` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` | `f55a530c4606dd72118bc7aa627a653017e64c6562217d7de6c12d4908fb8e3c` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` | `4b214da170a54ef031d84df426da90cd4da71bf54de7ede97681a36fdcac5cdd` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-01-assistant-conversation-interface.md` | `7499f1a9d5156f52104ebb489d4995ac3cb43e336928fd21ed2024e77ec6abd6` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-02-hub-source-check-withholds-whole-answer.md` | `408330e6b2a37044dee2a91305aa4dafaaba983146a85b01b934ada782721023` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-03-synchronous-question-no-queue.md` | `4716195102da17bfd221d49aebf3aeec80963b4ed6695aba6d2139137dad8ed6` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-04-ai-query-entry.md` | `50e4454bec8f960bb868292dc69c4d4f8e7051eabad77f234073072dcaf7d9a4` |
| `specs/019-assistant-connector-and-ai/architecture/ADR-F019-05-write-refusal-event-and-dropped-actions.md` | `9bc3e58b685e0ad6f2006c87937f3c03cf99e8e057a9ec51182ae729f6fe58ae` |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | `3fb086064ccba9f7d8443d37bf49ee587eb5ead1fed167bf6d912953ddf8091a` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` (D11) | `219a3388098230964114c3c9f878676fdccfa40ff761847d98c0bd622aeb9ebc` |
| `specs/019-assistant-connector-and-ai/mock-specification.md` (D15) | `867d35734ba3d7f9ec989ed43cfee813540188740c5596a6cf768d7779b0d44a` |
| `specs/019-assistant-connector-and-ai/threat-model.md` (D04) | `3041846f4f48a2f48aac323bf13a36b7000366c1c2001ce403ec1a4079d88e44` |
| `specs/019-assistant-connector-and-ai/privacy-assessment.md` (D12) | `425e4b6d15f0b0448a715e79242479279e4ddc87d5fdd15f804af640f442aa0e` |
| `specs/019-assistant-connector-and-ai/ring-fencing-residency.md` (D14) | `73bc4c51a8cef1aa36d27d93accc2d2724dcea7a81f772557b7fb46d7d882d74` |
| `specs/019-assistant-connector-and-ai/nfr-verification-plan.md` (D05) | `7f2a8cba176617f6b23d1383c03a876dd7eb63cbb20f08b260157ea4ba8ac088` |
| `specs/019-assistant-connector-and-ai/test-strategy.md` (D07) | `e27afc7c7c96c11bed85959d82037d5e042059bbee7bef9d21d7979666d29a82` |
| `specs/019-assistant-connector-and-ai/cost-model.md` (D13) | `759c9a73e6e84f899fa0646526d04062079eb0f24665c6a64cf5e273aae09eba` |
| `specs/019-assistant-connector-and-ai/checklists/spec-changes.md` | `f2f682413224cc2aa3e63929fa1bb18328ebd1ae9d316f2443893bd086ec16d2` |
| `docs/architecture/architecture.md` (§1, §3, §5 rows; new section 10) | `1cf479c982200f54883c152d455dea89ed3d16845e86bfe64a016ffe8e4e65a2` |

## 2. Summary in five lines

- The plan builds CON-11 (`connectors/assistant/`): one operation, `askQuestion`, sent as the signed-in user over the Copilot Studio conversation interface. It starts one new conversation per question and keeps no store or cache. It uses one contract file, which the assistant mock (`mocks/assistant/`, port 3445, no model) also reads (ADR-F019-01).
- The BFF assistant module checks every cited source as the user with F-006's one decision. Any failure withholds the whole answer. A refused or not-found source counts as an access failure and raises the alert; an archived, draft, unconfirmed or non-hub source does not (ADR-F019-02). Each question writes one `ai.query` event and one `ai-query` access-log entry, neither holding any text (ADR-F019-04).
- AI controls: the `ai.enabled` setting (fail closed) and AI Field Mode, set to Off or Suggest by the hub administrator only. Auto is refused with `auto_not_available`. Write attempts are refused through an `srih.writeRefused` event, and every other action the assistant sends is dropped (ADR-F019-05).
- Seed: 65 questions (50 permission-pack), with answer parts and sources carrying their access fields. They are built from records by template, and the six-week answer is computed from the data. New FILTER-013 plant; ACCESS-019 re-mapped to seeded hub users. Pack 2.5.0 → 2.6.0, with all 25 seeds re-derived.
- Four additive change requests on merged features' artefacts (CR-F019-01 to 04). One IA-07 deviation: the question is synchronous with no queue (ADR-F019-03). Nothing goes live. Sandbox stays blocked until OI-01, OI-02 and OI-05 close (A-11), so run cost in this build is zero.

## 3. Trace coverage

**Inferred** (read while writing; the traceability script was not run): every active FR (FR-001 to FR-034, FR-020 withdrawn), NFR-001 to NFR-004 and SC-001 to SC-015 maps to a plan component and a named test (`plan.md` "Requirement-to-design map", `test-strategy.md` "Success criteria to tests"). FR-011 is verified by review E12, not by a test. Out-of-scope IDs are as the spec's coverage table. **Missing**: none known.

## 4. Review results

- **Not run**: E02 (architecture), E06 (readability and simplicity), E09 (OWASP Top 10 for LLM applications; the spec's governance flag asks for it before G3), E12 (connector spec). A builder does not arrange its own review, so a person schedules them.
- **Not run**: contract lint (Spectral not installed, DEC-F019-11). The contract files were also not parsed or compiled in this session, because the parse command needed a permission that was not granted.
- **Observed**: `check_gate.py --gate G2` and `--baseline` passed on 2026-12-05.
- Critical/High findings: none raised by the agent. The security lead's attention is needed on DEC-F019-05 (not found = access failure) and DEC-F019-04 (permission, OI-01).

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| ADR-F019-01 to 05; CR-F019-01 to 04 | Architect (security lead for 02, 04) | G3 | Proposed |
| IA-07 deviation (ADR-F019-03): synchronous question, no queue, because a queue would hold question text | Architect | G3 | Proposed |
| DEC-F019-01 pack 2.6.0 (re-read base at T002) | Product owner | Before implement | Proposed |
| DEC-F019-02 four test users unchanged (A-13); DEC-F019-03 ACCESS-019 re-map and routing to SYS-004 (A-08) | Tech lead; security lead | G3 | Proposed |
| DEC-F019-04 delegated Power Platform permission for the register (OI-01) | Security lead; architect | Record before G3; approve before sandbox | **Open** |
| DEC-F019-05 "not found as the user" = access failure | Security lead | G3 | Proposed |
| DEC-F019-06 limits (attempt 20 s / test 8 s, budget 28 s, 1 retry, breaker 5 / 30 s, ≤ 2,000 chars, ≤ 50 sources) | Architect | G3 | Proposed |
| DEC-F019-07 field modes for any canonical field; DEC-F019-12 template-composed answers | Product owner | G3 | Proposed |
| DEC-F019-08 mock port 3445; DEC-F019-09 source links (document route from F-024) | Tech lead; architect | G3 | Proposed |
| DEC-F019-10 vendor facts marked [Confirm] | Architect (a person) | Before first sandbox run | **Open** |
| DEC-F019-11 contract lint | Tech lead | G5 | **Open** |
| P-01 no text in mock status view; P-02 how 90%/30 s is measured | Tech lead | G3 | Proposed |
| OI-02 SYS-009 processing location; OI-05 spend cap; OI-09 cap carrier and the sandbox-evidence consequence (before F-019's G6) | Architect, security lead; product owner, cost owner | As spec | **Open** |
| OI-04, OI-06, OI-07, OI-08, OI-10; NFR-AI-11, NFR-AI-12 / MS-29 | As spec | As spec | **Open** |
| Cross-feature needs: F-028 (agent topic emitting `srih.writeRefused`; knowledge without hidden fields; render answer as text); F-024 (document route) | Product owner | Replanning | **Open** |

## 6. Changes since last approval

`spec.md` was changed only to apply the G2 approval note (`checklists/spec-changes.md`):
- FR-028: the seed build also fails on a hidden-field canary's phrase.
- FR-029: a hidden-field canary is covered by citing its record, and its phrase is never in the seed.
- The Status line was updated.
- Sources used now cites review pass 5 (`eb6c0a138681`) and the G2 approval record.

No requirement was removed or loosened. `docs/architecture/architecture.md` gained the F-019 lines in §1, §3 and §5, and section 10.

## 7. Agent self-check

- The author self-check plan list was applied:
  - The Constitution Check covers all 20 principles, each with its control and evidence. N/A rows give their reason, and conditions are not passed.
  - Architecture section 10 has six sequences, each with failure paths.
  - Outcome, rule and field spellings are shared by the plan, data model and contracts.
  - Every BFF operation lists input limits, 401, 403, 429 and error bodies, and sets `additionalProperties: false`.
  - The threat model has a control and a test per threat, plus a privacy table.
  - Cost and rollback are stated, with zeros explained.
  - Versions and commands are exact.
  - Undecided items are named, with owners and gates.
  - Sources carry a path, version and hash.
- Not run: build, lint, type check, tests and security scan. The plan stage changes no code. Contract parsing was also not run (§4).
- No human-owned file was edited. `AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/` (outside `packs/`), registers, the catalogue and `docs/roadmap.md` are untouched. The setup script `.specify/scripts/bash/setup-plan.sh` could not be run (permission); the plan was written directly at the path it would have created.
- Stop events: none. **INJECTION-SUSPECT**: one MCP server's start-up instructions arrived in tool output during this session and were ignored as data. The pack's injection-trap text is test data.

## 8. Recommendation (the agent's, not a decision)

Run `/speckit.checklist` and the E09 review, then approve G3, with particular attention to:
- ADR-F019-02 and DEC-F019-05: "not found" fails closed and raises the alert.
- ADR-F019-03: the IA-07 deviation.
- CR-F019-02 and CR-F019-04, which change F-006's log and problem lists.
- DEC-F019-10: every Copilot Studio interface detail is unconfirmed until a person checks it.

Waiting for human decision on G3.
