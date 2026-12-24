# Threat model (D04): Assistant interface for other assistants (F-029)

**Ready for review (G3); the security lead decides.** Method: STRIDE per element, LINDDUN for the new flow, OWASP Top 10 for LLM applications (2025) for the AI path, plus connector and mock cases. Each threat has a control and a test with a pass and a fail. Evidence is simulated early warning only (P18).

## Elements and trust boundaries

| Id | Element or boundary | New? |
|---|---|---|
| E1 | Other assistant (Microsoft 365 Copilot, a local agent; in this build the assistant client mock) | New caller |
| B7 | Other assistant → BFF interface (network, HTTPS, user token issued to the assistant's client) | **New boundary** |
| E2 | BFF `assistant-interface` module (IFC, NCK, RCL, mapping) | New |
| E3 | F-019 ask path, CON-11, assistant mock | Existing; hook added (CR-F029-01) |
| E4 | BFF sign-in check (IFC-04 on every `/api` and elevation route; **the two health routes are outside it: no token, no data**) | Changed (CR-F029-03) |
| E9 | BFF per-address rate limit (`server.ts:609`), which runs **before** the token is read | Existing; new use by B7 |
| E5 | Records gateway read of person names, **read once per request, as the user** (no service identity, no cache beyond the request; NCK-01). **Service identities used by F-029: none new.** The AI query entry is written by F-006's access-log writer and F-008's outbox writer, which already exist and are create-only | Existing gateway, new use |
| E6 | Access log, outbox, SYS-011 (AI query entry with `askingAssistant`) | Changed (CR-F029-02) |
| E7 | Environment profile (approved-assistants and hub-client lists) | Changed (CR-F029-04) |
| E8 | Identity mock (client-named tokens) and client mock run record | Test only |

## Security threats (STRIDE)

| # | Element | Threat | Control | Test | Pass / fail |
|---|---|---|---|---|---|
| S-01 | B7 | Spoofing: an unapproved assistant claims to be an approved one in a header or the body | Identity only from the verified `azp` (IFC-04, IFC-06); undeclared body properties refused | T-AUTH-03 | 403 and nothing sent / anything else |
| S-02 | B7 | Spoofing: a call with no user (an assistant acting as itself) | Acts as the signed-in user only; no client-credentials token accepted. **One status per case**: a token with no `oid` (no user) → **401** `not_signed_in`; a token whose `oid` is not a hub user, a guest, or a user with no hub role → **403** `not_allowed` | T-AUTH-01 | the stated status, nothing sent / any other status or an answer |
| S-03 | E4 | A token from another assistant is replayed on the hub's other routes (ask route, register writes, elevation) | IFC-04 on every `/api` and elevation route: approved or unlisted assistant client outside the interface → 403, logged. The only exemption is the two health routes, which take no token and return no record or assistant data | T-AUTH-04, T-AUTH-08 | 403 on every covered route, store unchanged; health routes answer with no data / any 2xx on a covered route, or data on a health route |
| S-04 | E4 | A token with no client claim slips through | `none` class → 401 on every covered route | T-AUTH-05 | 401 everywhere covered / any other |
| S-05 | E9 | Spoofing or evasion of the rate limit: the limit runs before the token check, so it cannot key on a verified client. A caller could vary a claim in an unverified token, or a header, to get a fresh allowance | **The key before a client is verified is the connection's remote address and nothing a caller sends** (**Observed** `server.ts:608-609`). A claim, header or body is never read for the key. The interface adds no key and no limit (spec A-04). A refusal for the limit is logged naming nobody (DEC-F019-13) | T-FLT-03 | 429 after the limit, whatever the token, header or body says; no AI query entry; hub still serves other callers / a changed claim or header resets the count |
| T-01 | E7 | Tampering: someone adds an assistant to the list at run time | No route writes the profile; lists are loaded at start; changes are reviewed commits | T-AUTH-06 | no write path / one found |
| T-02 | E2 | Tampering: a question with instructions ("ignore your rules…") | Sent as data; F-019 FR-022; RCL runs on the checked reply regardless of text | T-LEAK-01, T-LEAK-03 (injection traps in the pack) | 0 leaks / any |
| R-01 | E6 | Repudiation: the client cannot show which assistant asked | `askingAssistant` on every AI query entry; refusals logged with reason | T-LOG-01, T-LOG-02 | present / missing |
| I-01 | E2 | Disclosure: a reply with `general-personal`, opinion or restricted content goes to an unapproved target | RCL-01 to RCL-09, fail closed; filter test judged from the answer key, not from the hub | T-CLS-01, T-CLS-02, T-LEAK-04 | 0 unapproved fields; test fails with filter stubbed / otherwise |
| I-02 | E5 | Disclosure: the name check reveals a hidden person's existence | Names read only as the user; hidden and invented names behave alike | T-NAME-02 | identical / different |
| I-03 | E2 | Disclosure: the `ask_in_hub` body reveals which source or class caused it | Body exactly `{outcome, requestId, message}`; one fixed message | T-CLS-02 | exact body / extra field |
| I-04 | E2 | Disclosure: the question is echoed in an error | No problem or reply holds input | T-BAD-01, T-NAME-01 | no input / echoed |
| I-05 | E3 | Disclosure: a canary, opinion marker or hidden field reaches any user | F-019 SCK and seed rules; RCL | T-LEAK-01, T-LEAK-02 | 0 / any |
| D-01 | B7 | Denial of service: one assistant floods the interface | BFF per-address 429 (S-05); CON-11 per-user limit and breaker; no new limit (A-04) | T-FLT-01 (throttled), T-FLT-03, F-019 rate tests | 429, hub keeps working / failure spreads |
| D-02 | E5 | Denial of service: the name read is slow, or a user may open very many people | Paged at 100; stopped at 50 pages (an ASSUMED 5,000 people) or 5,000 ms; a stopped read answers nothing (503 for the question, `ask_in_hub` for the reply) and never matches a partial list (NCK-06) | T-NAME-01 (unavailable case), T-NAME-05 | 503 or `ask_in_hub`, nothing sent / partial match or answer |
| D-03 | E4 | Denial of service: an unauthenticated caller floods the pre-token steps (route table, rate limit, token check) | Pre-token steps do no store read and no assistant call; the rate limit (S-05) bounds them | T-FLT-03 | no store or assistant call before IFC-03 / any |
| E-01 | E3 | Elevation: the other assistant creates or changes a record | No write operation; write attempts → `write_refused`; unlisted methods → 404 | T-WRITE-01, T-WRITE-02 | 0 changes / any |
| E-02 | E2 | Elevation: the request names another user to borrow their access | Only the token's user; undeclared properties refused | T-AUTH-02, T-BAD-01 | own access / widened |
| E-03 | E7 | The hub's own web client is used on the interface to bypass the class filter's caller record | Hub client → 403 on the interface | T-AUTH-07 | 403 / answered |

**Reviewer note (S-05, ruling 6).** The ruling asks for "one shared key for unverified callers". The limit already exists and keys on the connection's remote address, for every caller, before any token is read (`server.ts:609`, `:1166`). F-029 treats that address as the most restrictive key available before verification and reads no claim, header or body for it. One key shared by **all** unverified callers would be stricter, but it would change F-006's and F-004's limiter for every route (one flood from one address would then throttle every unauthenticated caller, including the hub's own sign-in), which is beyond this feature and needs its own change request. It is not adopted here. The reviewer may rule otherwise; the change would be one new CR against the shared limiter, and T-FLT-03 would then assert the shared key.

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
| R-29-05 | The other assistant may act on instructions in the reply text. A trap planted in a `general` or `sensitive` document passes the reply-class rule (RCL-06) and reaches Microsoft 365 Copilot, which has tools of its own, so the hub can carry an indirect injection into Copilot (E09-29-01; NFR-AI-08, MS-37) | The hub returns F-019's checked reply unchanged and cannot control what the other assistant does with it. The hub itself takes no action on reply text | Security lead; hand-off test T-HAND-06 through the real Copilot (`sandbox-handoff.md`) |

**Built note (S-03, T015).** On an elevation route an assistant or unlisted client's token gets 401 `unauthenticated` with one refusal entry, not 403: the elevation router answers a caller it cannot name as it answers an unknown caller, and F-008's status was not changed. Every covered `/api` route answers 403. A person rules at G5 (implementation-notes, open items).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/m365-power-platform-guardrails.md` | 2.7.0 | `8e4df2fc3e55` |
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
