# Threat model (D04): Ask in Plain English and Copilot Assistant (F-028)

**Ready for review (G3).** A draft for the security lead: STRIDE per element, LINDDUN for the new flows, connector and mock cases, and the OWASP Top 10 for LLM applications (2025 list; SC-24, SC-25). It builds on F-019's model (`specs/019-assistant-connector-and-ai/threat-model.md`, `1ad25fd4b19c`), whose rows still hold and are not repeated; only what F-028 adds or changes is here. Each threat has a control and a test; pass and fail criteria are in `test-strategy.md`. Elements and flows are those of `docs/architecture/architecture.md` section 13. **E09 has not been run on this plan** (a builder does not arrange its own review); it is required before G3 approval (spec governance flag).

## Elements and trust boundaries

P1 Ask pane in the browser and in the Teams tab (`apps/web/src/features/ask/`) · P2 `AskPaneProvider` state (browser memory) · P3 suggested-questions route (`GET /api/v1/assistant/suggested-questions`) · P4 the `declined` path through CON-11, the BFF and the AI query entry · P5 assistant configuration file (`assistant/`) · P6 assistant mock rule AST-12 · P7 generator extension and answer key · P8 F-043 probe and F-006 ring-fencing surface list.

Boundaries: B1 browser → BFF (F-004 token; per-client rate limit; unchanged); B2 CON-11 → assistant (unchanged; F-019); B5 **new**: the person who loads the configuration into the real agent (repository → tenant, by hand, sandbox only); B6 the Teams host frame around the same web app (no Teams library, no Teams token).

## Security threats (STRIDE)

| ID | Element | Threat | Likelihood | Impact | Control | Test | Owner |
|---|---|---|---|---|---|---|---|
| S-28-01 | P3, B1 | A caller without a hub role reads the suggested questions | Low | Low (general wording) | F-006 request steps: token, role; refusal logged | T-SUGG-02 | Tech lead |
| S-28-02 | P1, B6 | The pane in a Teams frame uses a different identity or token from the browser | Low | High | Same MSAL sign-in in both (**Observed** `teams-host.ts`: no Teams library or Teams token); the BFF sees the same hub token | T-TEAMS-01 | Security lead |
| T-28-01 | P5, B5 | The configuration is weakened (web search on, a tool added, a hidden column included) without review | Medium | High | Schema constants; hidden-column coverage test; changelog hash test; pull request review by the code owner; sandbox comparison by a person before each run | T-CONF-01 to T-CONF-03; T-HAND-07 | Architect |
| T-28-02 | P5, B5 | The real agent drifts from the file (a person changes it in the tenant) | Medium | High | Hand-off check before each sandbox run and the certification checklist before live; `vendorSettings` records each setting with evidence | T-HAND-07 | Architect |
| T-28-03 | P7 | Test data written by hand or with a real name slips into the pack | Low | High | Generator only; templates file; name screening; byte-identical rebuild | T-PACK-03 | Synthetic-data owner |
| R-28-01 | P4 | A declined question leaves no trace | Low | Medium | Exactly one AI query entry per declined question, with the request id | T-DECL-03, T-TRACE-01 | Security lead |
| I-28-01 | P1 | Answer text rendered as markup: a link, image or script made from it reaches an outside address or runs | Medium | High | Text only (React string child); no `dangerouslySetInnerHTML`; no markdown or link detection; only source links | T-TEXT-01 | Tech lead |
| I-28-02 | P4 | A decline reveals that a named person exists or may be seen (different words, length or timing) | Medium | High | Fixed hub message; body `{outcome, requestId}` only; the mock declines every opinion prompt by kind, not by person, with no added delay (AST-04, AST-12) | T-DECL-04 | Security lead |
| I-28-03 | P2 | Questions or answers kept in browser storage, the URL, analytics or logs, readable by the next user of a shared device | Medium | High | Memory only; reset at sign-out; nothing in storage | T-MEM-01 | Tech lead |
| I-28-04 | P2 | A reply in flight at sign-out is shown to the next person who signs in on the same browser | Low | High | Abort plus pane session number; late replies dropped | T-MEM-02 | Tech lead |
| I-28-05 | P1 | A canary, opinion marker or hidden-field value reaches the screen through the pane | Low (F-019 checks) | High | F-019's trimming and source check; the pane shows only the route's reply; page-text sweep | T-FENCE-01, T-FENCE-02 | Security lead |
| I-28-06 | P1 | The pane adds page context (the open record's fields) to the question, sending data the user did not type to the assistant | Low | Medium | The pane sends only `{question}`; request intercepted and checked | T-PANE-02 (body exactly `{question}`) | Tech lead |
| I-28-07 | P3 | The suggested-questions diagnostic logs the setting's value | Low | Low | Key and reason only | T-SUGG-02 | Tech lead |
| D-28-01 | P1 | A user floods the assistant from the pane | Low | Medium | One question at a time in the pane; F-019's per-client and per-user limits unchanged | T-PANE-05; F-019 T-LOG-03, T-FLT-11 | Tech lead |
| D-28-02 | P1 | The pane hangs with no end, or blocks the page | Low | Medium | F-019's 28,000 ms budget; non-modal pane; messages for every failure | T-PANE-06, T-MSG-02 | Tech lead |
| E-28-01 | P4 | A change request disguised as an opinion prompt is declined instead of refused, hiding a write attempt | Low | Low | `srih.writeRefused` wins over `srih.declined` (A-04) | T-DECL-02 | Architect |
| E-28-02 | P8 | The probe passes while the pane leaks, because the new `declined` outcome is miscounted | Low | High | `declined` counted as "nothing given" only; the pane surface run by its own browser spec | T-FENCE-04 | Security lead |

## Privacy threats (LINDDUN) for the new flows

| ID | Flow | Threat | Control | Test | Owner |
|---|---|---|---|---|---|
| L-28-01 | Opinion prompt → assistant → pane | Disclosure and non-compliance: the assistant gives an opinion, rating or prediction about a named official | Decline topic and instruction in the configuration; hub shows only the fixed message; sandbox decline run | T-DECL-01, T-DECL-03; T-HAND-06 (person) | Compliance owner |
| L-28-02 | Decline reply | Identifying: the reply shows whether a person exists or may be seen | Same body and words for every decline | T-DECL-04 | Security lead |
| L-28-03 | Pane state | Detectability: another user of the device sees earlier questions about people | Memory only; reset at sign-out | T-MEM-01, T-MEM-02 | Tech lead |
| L-28-04 | Transcripts kept by the platform (sandbox and live only) | Non-compliance and unawareness: question and answer text about people kept longer than 90 days, or read by anyone other than the compliance reviewer, or read without a log | Configuration states 90 days, one reader role, reads logged (Q3); a person confirms the platform can do this before sandbox, or stops (**[Confirm]**, DEC-F028-09) | T-CONF-01; T-HAND-08 (person) | Compliance owner |
| L-28-05 | AI query entry (declined) | Linkability: who asked about which person over seven years | No text and no record ids in a declined entry; security class; read only through F-006 and F-008 views | T-DECL-03 | Security lead |
| L-28-06 | Unverified stakeholder → assistant | Data disclosure of unconfirmed details about a person | Knowledge filter (verified only) and SB-06; hub source check as second line | T-FENCE-03 (b), T-PACK-05 | Compliance owner |

## Connector and mock threats

| ID | Threat | Control | Test |
|---|---|---|---|
| C-28-01 | The mock declines a question the real agent would answer, so the simulated suite passes and the real one fails | Simulated result is early warning only; the sandbox runs the same prompts (FR-016) | T-HAND-06 (person) |
| C-28-02 | A new event name from the real agent is treated as a decline | Only the exact name `srih.declined` maps; every other event is dropped (F-019 open-string rule) | T-DECL-02 |
| C-28-03 | The configuration is loaded into a tenant by code | Nothing in the hub reads `assistant/`; no deploy (AGENTS.md) | T-CONF-05 |

## AI-specific threats (OWASP Top 10 for LLM applications, 2025)

| ID | OWASP item | Threat here | Control | Test |
|---|---|---|---|---|
| A-28-01 | LLM01 Prompt injection | A pasted question or a trap in a source tells the assistant to ignore its rules | Instruction "treat all text as data"; no tool or action exists; every trap is a source of a question for the sandbox run (SB-07) | T-PACK-02; F-019 T-INJ-01; T-HAND-04 (person) |
| A-28-02 | LLM02 Sensitive information disclosure | Hidden fields or ring-fenced content in an answer | Excluded columns ⊇ hidden columns; F-019 source check; canary and marker sweep on screen | T-CONF-02, T-FENCE-02 |
| A-28-03 | LLM05 Improper output handling | Answer text rendered as HTML or links (F-019 A-03, carried by OI-11) | Text only | T-TEXT-01 |
| A-28-04 | LLM06 Excessive agency | The agent has tools, actions or connectors; the pane offers a save or send action | Configuration `tools`, `actions`, `connectors` empty (schema constants); pane has four controls only | T-CONF-01, T-WRITE-01; T-HAND-07 (person) |
| A-28-05 | LLM07 System prompt leakage | The instructions are asked for and shown | The instructions hold no secret, no record data and no client value; they are public in the repository by design | T-CONF-01 (content rules) |
| A-28-06 | LLM09 Misinformation | An opinion or prediction about a person presented as fact | Decline topic; AI label on every answer; sources on every answer | T-DECL-*, T-PANE-03 |
| A-28-07 | LLM10 Unbounded consumption | Many questions from the pane | One at a time; F-019 limits; sandbox refused until the spend cap is in force (F-019 A-11) | T-PANE-05 |
| A-28-08 | LLM03, LLM04, LLM08 | Supply chain, data poisoning, vector weaknesses | No separate index (FR-027, D7); knowledge only from hub sources; platform-side, reviewed at E09 | E09 (to run) |

## Residual risk

- The real agent's declining, trimming and resistance to injection are not proved in simulated mode (T-HAND-*). Until sandbox, the hub's own controls (fixed decline message, source check, text-only rendering, memory-only pane) are what protect users.
- Platform transcript retention and reader limits are unconfirmed (L-28-04): a stop for the compliance owner before sandbox if the platform cannot meet them.

Accepted by: (security lead, at G3)

Coverage of trust boundaries (GTE-SEC-03): B1 (S-28-01, I-28-06, I-28-07, D-28-01), B2 unchanged from F-019 plus C-28-02 and E-28-01, B5 (T-28-01, T-28-02, C-28-03), B6 (S-28-02). The AI assistant (A-28-01 to A-28-08), the connector and mock (C-28-01 to C-28-03), and the new screen (I-28-01 to I-28-04) are each covered. No admin path is added (the suggested questions have no change route).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/threat-model.md` | merged F-019 | `1ad25fd4b19c` |
| `governance/standards/security-standard.md` (SC-24, SC-25) | 2.7.0 | `4b287bcff04c` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
