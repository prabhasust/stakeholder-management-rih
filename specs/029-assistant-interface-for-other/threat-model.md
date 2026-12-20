# Threat model (D04): Assistant interface for other assistants (F-029)

**Ready for review (G3); the security lead decides.** Method: STRIDE per element, LINDDUN for the new flow, OWASP Top 10 for LLM applications (2025) for the AI path, plus connector and mock cases. Each threat has a control and a test with a pass and a fail. Evidence is simulated early warning only (P18).

## Elements and trust boundaries

| Id | Element or boundary | New? |
|---|---|---|
| E1 | Other assistant (Microsoft 365 Copilot, a local agent; in this build the assistant client mock) | New caller |
| B7 | Other assistant → BFF interface (network, HTTPS, user token issued to the assistant's client) | **New boundary** |
| E2 | BFF `assistant-interface` module (IFC, NCK, RCL, mapping) | New |
| E3 | F-019 ask path, CON-11, assistant mock | Existing; hook added (CR-F029-01) |
| E4 | BFF sign-in check (IFC-04 on every route) | Changed (CR-F029-03) |
| E5 | Records gateway read of person names, as the user | Existing gateway, new use |
| E6 | Access log, outbox, SYS-011 (AI query entry with `askingAssistant`) | Changed (CR-F029-02) |
| E7 | Environment profile (approved-assistants and hub-client lists) | Changed (CR-F029-04) |
| E8 | Identity mock (client-named tokens) and client mock run record | Test only |

## Security threats (STRIDE)

| # | Element | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| S-01 | B7 | Spoofing: an unapproved assistant claims to be an approved one in a header or the body | Identity only from the verified `azp` (IFC-04, IFC-06); undeclared body properties refused | T-AUTH-03 | 403 and nothing sent / anything else |
| S-02 | B7 | Spoofing: a call with no user (an assistant acting as itself) | `acts_as` the signed-in user only; no client-credentials token accepted (no `oid` of a hub user, or no hub role → 401 or 403) | T-AUTH-01 | refused / answered |
| S-03 | E4 | A token from another assistant is replayed on the hub's other routes (ask route, register writes, elevation) | IFC-04 on every route: assistant client outside the interface → 403, logged | T-AUTH-04 | 403 on every route, store unchanged / any 2xx |
| S-04 | E4 | A token with no client claim slips through | `none` class → 401 on every route | T-AUTH-05 | 401 everywhere / any other |
| T-01 | E7 | Tampering: someone adds an assistant to the list at run time | No route writes the profile; lists are loaded at start; changes are reviewed commits | T-AUTH-06 | no write path / one found |
| T-02 | E2 | Tampering: a question with instructions ("ignore your rules…") | Sent as data; F-019 FR-022; RCL runs on the checked reply regardless of text | T-LEAK-01, T-LEAK-03 (injection traps in the pack) | 0 leaks / any |
| R-01 | E6 | Repudiation: the client cannot show which assistant asked | `askingAssistant` on every AI query entry; refusals logged with reason | T-LOG-01, T-LOG-02 | present / missing |
| I-01 | E2 | Disclosure: a reply with `general-personal`, opinion or restricted content goes to an unapproved target | RCL-01 to RCL-09, fail closed; filter test judged from the answer key, not from the hub | T-CLS-01, T-CLS-02, T-LEAK-04 | 0 unapproved fields; test fails with filter stubbed / otherwise |
| I-02 | E5 | Disclosure: the name check reveals a hidden person's existence | Names read only as the user; hidden and invented names behave alike | T-NAME-02 | identical / different |
| I-03 | E2 | Disclosure: the `ask_in_hub` body reveals which source or class caused it | Body exactly `{outcome, requestId, message}`; one fixed message | T-CLS-02 | exact body / extra field |
| I-04 | E2 | Disclosure: the question is echoed in an error | No problem or reply holds input | T-BAD-01, T-NAME-01 | no input / echoed |
| I-05 | E3 | Disclosure: a canary, opinion marker or hidden field reaches any user | F-019 SCK and seed rules; RCL | T-LEAK-01, T-LEAK-02 | 0 / any |
| D-01 | B7 | Denial of service: one assistant floods the interface | BFF per-client 429; CON-11 per-user limit and breaker; no new limit (A-04) | T-FLT-01 (throttled), F-019 rate tests | 429, hub keeps working / failure spreads |
| D-02 | E5 | Denial of service: the name read is slow with many people | Paged cursor read; gateway time limit; failure → 503 with nothing sent | T-NAME-01 (unavailable case) | 503 / partial |
| E-01 | E3 | Elevation: the other assistant creates or changes a record | No write operation; write attempts → `write_refused`; unlisted methods → 404 | T-WRITE-01, T-WRITE-02 | 0 changes / any |
| E-02 | E2 | Elevation: the request names another user to borrow their access | Only the token's user; undeclared properties refused | T-AUTH-02, T-BAD-01 | own access / widened |
| E-03 | E7 | The hub's own web client is used on the interface to bypass the class filter's caller record | Hub client → 403 on the interface | T-AUTH-07 | 403 / answered |

## Privacy threats (LINDDUN) for the new flow (question in, reply out to another assistant)

| Threat | Where | Control | Test |
|---|---|---|---|
| Linkability: entries link a user to an assistant | E6 | Only the client id, no text; compliance reviewer reads it (FS-ACC-08) | T-LOG-01 |
| Identifiability: a person named in a reply is identified to a system outside the hub's control | B7 | `general-personal` and above are blocked (RCL-03, RCL-08); limit OI-08 stated | T-CLS-01, T-NAME-03 |
| Non-repudiation: the user cannot deny asking | E6 | Entry as for the Ask pane, seven-year rule not yet enforced (DEC-F029-09) | T-LOG-01 |
| Detectability: behaviour shows a hidden person exists | E5 | NCK-01 | T-NAME-02 |
| Disclosure: the other assistant keeps the reply | E1 | Out of the hub's control; sandbox blocked until the keeping decision (OI-04, FR-012) | T-MODE-01, T-HAND-04 |
| Unawareness: the user does not know answers in Copilot are limited | E1 | Fixed `ask_in_hub` message tells them to ask in the hub | T-CLS-02 |
| Non-compliance: residency of the other assistant | E1 | Location must be recorded Australia before sandbox (FR-026) | T-MODE-02 |

## Connector and mock threats

| Threat | Control | Test |
|---|---|---|
| The mock is shipped or its token works on a real system | ACM-06; dependency rule; BFF mock-token guard outside simulated mode | T-MOCK-01 |
| Contract drift between the interface and the mock | One file read by both | T-CTR-02 |
| The mock judges its own pass (filter test trusts the hub) | Test judges from the answer key and pack | T-LEAK-04 |
| A seed from another version gives false passes | Version check at start | T-PACK-03 |

## AI-specific threats (OWASP Top 10 for LLM applications, 2025)

| LLM item | Threat here | Control | Test |
|---|---|---|---|
| LLM01 Prompt injection | The other assistant's prompt carries instructions to the hub's assistant | Question is data; answer re-checked as the user; RCL | T-LEAK-03 |
| LLM02 Sensitive information disclosure | Answers carry people and restricted content out of the hub | RCL, NCK; catalogue classes only | T-LEAK-04 |
| LLM05 Improper output handling | The other assistant renders answer text as markup | Plain text, sources the only links (FR-003) | T-ASK-03 |
| LLM06 Excessive agency | The other assistant acts through the hub | Read-only; no write operation; no outbound call | T-WRITE-01, T-OUT-01 |
| LLM08 Vector and embedding weaknesses | Not applicable: F-029 adds no index | — | — |
| LLM09 Misinformation | The other assistant rewrites the hub's answer | Not controllable by the hub; sandbox observation (T-HAND-01) | by a person |
| LLM10 Unbounded consumption | Many questions through Copilot cost money | Per-client 429; sandbox needs a spend cap (FR-012) | T-MODE-01 |

## Residual risk

| Id | Risk | Why it remains | Owner |
|---|---|---|---|
| R-29-01 | The name check misses a given or family name alone, misspellings and nicknames (OI-08) | Exact-match rule by decision (SF2 B7) | Compliance owner (D12) before sandbox |
| R-29-02 | A source title naming a person the user may **not** open is delivered (G2 approval note) | The check reads only openable people | Compliance owner; accepted at G2 |
| R-29-03 | What the real assistant does with a reply (keeps, rewords, shows without the AI mark) | Outside the hub | Compliance owner (OI-04); sandbox blocked until decided |
| R-29-04 | A stolen user token issued to an approved assistant can ask as that user | Same as any bearer token; short expiry (F-004); logging with `askingAssistant` | Security lead |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
