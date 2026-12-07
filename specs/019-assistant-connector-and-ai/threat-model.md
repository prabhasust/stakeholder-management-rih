# Threat model (D04): Assistant Connector and AI Controls (F-019)

**Ready for review (G3).** A draft for the security lead: STRIDE for security, LINDDUN for privacy, connector cases, and the OWASP Top 10 for LLM applications (SC-24, SC-25). The independent E09 review ran on 5 Dec 2026 (0 blocking; `governance/packs/019-assistant-connector-and-ai/reviews/E09-ai-feature-safety-review.md`); plan feedback 2 items 12 to 19 are applied here (A-03, A-08, D-02, A-05). Each threat has a control and a test; pass and fail criteria are in `test-strategy.md`. Elements and flows are those of `docs/architecture/architecture.md` section 10.

## Elements and trust boundaries

E1 BFF assistant module (ask route, source check, AI query entry, AI control routes) · E2 CON-11 connector (in-process) · E3 SYS-009 / assistant mock (network: TLS ≥ 1.2, user's delegated token) · E4 source reads through F-006 `readOne` (CON-08) and F-007's documents gateway (CON-05) · E5 settings (`srih_setting`, `srih_aifieldmode`) · E6 access log and security-event outbox · E7 seed and generator (build time) · E8 answer key (tests only).
Boundaries: B1 browser → BFF (F-004 token, rate limit); B2 connector → assistant (network; Power Platform API on behalf of the user); B3 BFF → records and documents stores (as the user); B4 mock-control loopback (F-002).

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| S-01 | E2 | A service identity asks and results are filtered afterwards | Port refuses `service`; no call without a user | T-ID-01 |
| S-02 | E3 | A real token accepted by the mock, or a mock token by the real service | Mock JWT (`MOCK-KEY-`, run issuer, `simulated: true`) plus run credential; real tokens 401 | T-MCK-02 |
| S-03 | E1, B2 (on-behalf-of exchange, sandbox only) | Spoofing and elevation through the exchange: (a) **audience confusion**: the hub token is sent to the assistant, or the exchanged token is accepted by another API; (b) **token cache**: an exchanged token kept too long, kept where another user's request or a log can reach it, or reused for a different user; (c) **the BFF's confidential-client credential** leaks or is used for anything but the exchange | (a) Exchange requests only the Power Platform API audience and the one approved delegated permission (DEC-F019-04); the connector sends only the exchanged token. (b) Held in BFF process memory only, keyed by user `oid` and audience, dropped at or before its `exp`; never on disk, in a log, a diagnostic or the browser (F-004 `storeTokenFor` pattern). (c) Credential in the hosting key store (F-011), never in the repository, web app or logs; used only for the exchange; no application permission. Simulated mode has no exchange (mock JWT) | **Sandbox-only check by a person**: T-OBO-01, run by the security lead before the first sandbox run (`test-strategy.md`, "By a person"); pass = (1) to (3) true, fail = any not true. In simulated mode, T-ID-01 and T-LOG-01 show no token in any log |
| T-01 | E2 | A malformed or tampered reply shown as an answer | Whole stream read and validated against the contract; else `bad_data` | T-FLT-03, T-CTR-01 |
| T-02 | E1 | A non-administrator changes the AI switch or a field mode | F-006 configuration grant (hub administrator only); refusal logged | T-CTL-03 |
| T-03 | E1 | Auto set for a field | Refused (`auto_not_available`) whatever approver is named | T-CTL-06 |
| R-01 | E6 | A question cannot be traced | Exactly one event and one access-log entry per question with the request id; log failure → 503, nothing shown | T-LOG-01, T-RID-01 |
| I-01 | E1 | A cited source the user may not open is shown | Source check as the user with F-006's decision; whole answer withheld; alert | T-SCK-01, T-SCK-04 |
| I-09 | E1, E4 | A hidden record's existence revealed by treating "not found" differently from "refused" | Not found as the user (deleted or hidden) is `denied` with the alert, the same as refused; no service-identity existence check (**Decision PF1**, DEC-F019-05) | T-SCK-06 |
| E-03 | E2, E1 | The assistant's 401 or 403 passed through as a hub 401 or 403, making the web app treat the hub sign-in as failed | BFF maps connector `unauthorised` / `forbidden` to `200 ai_unavailable`; no retry | T-FLT-07 |
| I-02 | E1 | Answer text carries content of a failing source | Never trimmed: whole answer withheld | T-SCK-04 |
| I-03 | E1 | A hidden record's existence revealed (reply or timing) | Same body as an unknown question; no extra mock delay | T-PERM-03 |
| I-04 | E3, E7 | Hidden-field (opinion) content reaches SYS-009 or an answer | SB-03 at build; AST-06; never in what SYS-009 is given; F-028 knowledge configuration | T-SEED-02, T-OPN-01 |
| I-05 | E1 | A cached or kept answer reaches another user or a mover | No cache, no history, no kept reply | T-NOC-01, T-MOV-01 |
| I-06 | E2 | A field of an unapproved class sent | F-002 filter; question text only | T-DCF-01 |
| I-07 | E7, E8 | The answer key loaded into the hub or the mock | Mock reads its seed only; file-access guard | T-KEY-03 |
| I-08 | E1 | A title from the assistant reveals a record | Titles from the hub's own read as the user | T-ASK-01, T-SCK-01 |
| D-01 | E3 | Assistant slow, throttled or down; callers hang | Attempt limit, budget, Retry-After, breaker; record doors unaffected | T-FLT-01 to T-FLT-05, T-CTL-07 |
| D-02 | E1 | One user floods the assistant | BFF per-client limit (F-006); connector per-user request limit (F-002 `createPerUserRateLimiter`, 50% of the configured limit) | T-LOG-03 (the BFF's 429 over its per-client limit, plan feedback 2 item 17); T-FLT-02 (the assistant's own 429) |
| E-01 | E2 | Sandbox or live used without permission, location or cap | Factory refuses with the missing condition | T-MODE-02, T-MODE-03 |
| E-02 | E3 | The mock shipped to a client | Separate folders; dependency rules; not in the inventory | T-MCK-09 |

## Connector and AI cases (OWASP Top 10 for LLM applications, 2025 list)

| ID | OWASP item | Threat here | Control | Test |
|---|---|---|---|---|
| A-01 | LLM01 Prompt injection | A question, a trap document or an answer holds instructions | Text is data; passed unchanged; the hub and connector parse no instruction; no tool or write path exists | T-INJ-01 (every trap document in the seed, and a question-text injection case; plan feedback 2 item 15) |
| A-02 | LLM02 Sensitive information disclosure | The assistant reveals ring-fenced, restricted or opinion content | Assistant trimming + hub source check; no hidden field given to SYS-009; canary sweep | T-PERM-01, T-CAN-01, T-OPN-01 |
| A-03 | LLM05 Improper output handling | Answer text rendered or executed | Returned as plain data; the BFF contract states on `answerText` "plain text; render as text, never HTML or markdown links" (plan feedback 2 item 14); the web app (F-028) renders it so, carried by open item OI-11 | T-INJ-01; T-CTR-01 (the contract text); F-028's own test (OI-11) |
| A-04 | LLM06 Excessive agency (hub side) | The assistant asks the hub to write, send or act | No write operation; `srih.writeRefused` only; all other actions dropped | T-WRT-01, T-WRT-02 |
| A-08 | LLM06 Excessive agency (**platform side**, plan feedback 2 item 13) | The real agent is configured with tools, actions, Power Automate flows or connectors of its own, so it writes to Dataverse or sends something on the platform side without the hub ever seeing a write request; the hub's "no write path" control does not reach it | Certification checklist (`connector-specification.md` §12): the agent has **no tools, actions or connectors except the change-request topic** that emits `srih.writeRefused`, checked in its configuration by a person before sandbox; F-028 configures the agent so (OI-11). Simulated mode cannot show this (connector spec §10) | **By a person, sandbox**: T-WRT-03 (the five write-attempt questions → `write_refused`, and the sandbox Dataverse is unchanged: row counts and last-modified times of the hub tables equal before and after); the configuration check in §12 |
| A-05 | LLM09 Misinformation | An answer without a checkable source; or answer text drawn from content the agent did not cite (plan feedback 2 item 18) | No answer without ≥ 1 source (`answer-view.ts`); every cited source checked; AI-generated marker. Uncited content passes the source check and cannot be shown in simulation (connector spec §10); it is a sandbox permission-pack criterion | T-ASK-01, T-ASK-03; **by a person**: T-SBX-01 |
| A-06 | LLM10 Unbounded consumption | Uncapped AI usage cost | Sandbox and live refused until an AI spend cap is in force (A-11); rate limits | T-MODE-03 |
| A-07 | LLM03, LLM04, LLM07, LLM08 | Supply chain, data poisoning, system-prompt leakage, vector weaknesses | Platform-side (F-028, F-036); out of the hub's code here. Hidden fields out of knowledge sources, web search off and versioned prompts are carried by F-028 (OI-11) | Review E09 (run, 0 blocking); F-028 (OI-11) |
| C-01 | Connector | Duplicate reply shown twice | De-duplicated | T-FLT-04 |
| C-02 | Connector | Unknown citation form treated as a hub record | Unknown → withheld as unapproved | T-MAP-01, T-SCK-02 |

## Privacy threats (LINDDUN) for the new data flows

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| L-01 | Question → SYS-009 | Disclosure: personal details typed in a question leave the region | Sandbox refused until SYS-009 is recorded Australia **and** data movement across regions is confirmed off (OI-02, MS-27; plan feedback 2 item 12); each flag recorded with who set it (data-model §12) | T-MODE-03; T-SBX-00 (by a person) |
| L-02 | Answer → user | Disclosure of opinion about a named person | No opinion class to or from SYS-009 for anyone (SF1 OI-03) | T-OPN-01 |
| L-03 | Logs | Detectability: question or answer text kept | Text-free entries; payload-free diagnostics | T-LOG-01, T-NOC-01 |
| L-04 | Hub components | Non-compliance: hub keeps a copy of answers about people | No store, cache or history (FR-006, NFR-ARC-01) | T-NOC-01 |
| L-05 | AI query entry | Linkability: who asked about which records | Security class; read only through F-006 and F-008's controlled views | T-LOG-01 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `docs/architecture/architecture.md` (section 10, with S7) | after plan feedback 2 | `1a8693300fdf` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-1.md` (PF1; items 1, 6) | 2026-12-05 | `610e050be1c8` |
| `specs/019-assistant-connector-and-ai/review/plan-feedback-2.md` (items 12 to 18) | 2026-12-05 | `1465d6ad0a49` |
| `governance/packs/019-assistant-connector-and-ai/reviews/E09-ai-feature-safety-review.md` | 2026-12-05 | `52ae4bad420f` |

Coverage of trust boundaries (GTE-SEC-03): B1 (S-01, T-02, T-03, D-02, E-03), B2 (S-02, S-03, T-01, I-06, D-01, E-01, A-01 to A-06, A-08), B3 (I-01, I-08, I-09), B4 (S-02, E-02). The AI assistant (A-01 to A-08), the connector (C-01, C-02) and admin access (T-02, T-03) are each covered. Capture flows are not part of F-019 (F-018, F-020).
