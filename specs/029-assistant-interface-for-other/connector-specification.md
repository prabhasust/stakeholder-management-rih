# Connector specification (D11) — CON-18 Assistant interface for other assistants

**Ready for review (G3).** The structure mirrors F-019's CON-11 specification (§1 to §12). CON-18 is **inbound**: the other assistant calls the hub, and the hub never calls it (FR-011). Source: F-029 spec FR-001 to FR-030; catalogue SYS-018; SIM-CON-01 to SIM-CON-10.

## 1. Identity

| Item | Value |
|---|---|
| Connector | CON-18 |
| System | SYS-018 Microsoft 365 Copilot and approved local agents (catalogue `status: not_approved`, `wave: 1`, `release: MVP`) |
| Code | `services/bff/src/assistant-interface/` (production, apart from the mock; SIM-CON-07) |
| Mock | `mocks/assistant-client/`, the assistant client mock of SIM 5.17 (`mock-specification.md`) |
| Contract | `contracts/assistant-interface.openapi.yaml` 1.0.0; the mock reads the same file (SIM-CON-03) |
| Owner | Tech lead (build); architect (contract) |

## 2. Pattern and port

Inbound: the assistant calls the hub's BFF route. The route is the adapter. F-019's `askAssistant` (the port to the hub's assistant, through CON-11) does the work. The one mapping from F-019's reply to the interface's reply is `reply-mapping.ts` (FR-024).

## 3. Operations

| Operation | Method and path | Writes? |
|---|---|---|
| `askOnBehalfOfUser` | `POST /api/v1/assistant-interface/questions` | No record. One AI query entry (an audit write, by F-006's and F-008's existing writers) |
| `listOperations` | `GET /api/v1/assistant-interface/operations` | No |
| health (shared) | `GET /health/live`, `GET /health/ready` (F-013) | No |

Nothing else is offered (FR-009). Update by chat (FS-R2-20) is not built, and no setting turns it on.

## 4. Authentication and permissions

- **As the signed-in user only** (`acts_as: signed-in user`). The user's hub token is issued to the asking assistant's client (`azp`).
- Checks IFC-01 to IFC-06 (`data-model.md` §2).
- The approved-assistants list is in the environment profile, which is reviewed configuration (ADR-F029-02).
- No service identity reads a business record. The name check reads as the user (ADR-F029-04).
- **Permission**: no new Graph scope and no new app permission. The real assistant's sign-in method is unconfirmed (OI-02, T-HAND-02).

## 5. Data

- **In**: `question` (1 to 2,000 characters, labelled `restricted`, never kept, logged or echoed) and the request id.
- **Out**: only replies whose content is wholly `general` or `sensitive` (RCL, catalogue `data_classes`). Otherwise `ask_in_hub`. Fixed messages are `general`.
- **Field labels**: as F-019's, never lowered (Q6).
- **Filter before sending**: the classification filter runs before the reply leaves the hub (IA-16, NFR-INT-08), and also before the question goes to the assistant (IFC-10).

## 6. Limits and behaviour

- Rate: the BFF's per-client limit gives 429 (DEC-F019-13). CON-11 has its own per-user limit (F-019). No new limit (spec A-04).
- Size: question up to 2,000 characters; answer up to 20,000; sources up to 50 (F-019 DEC-F019-06).
- Time: F-019's 28,000 ms budget. The name-check read is a records-gateway read, before the budget starts. It is stopped at 50 pages or 5,000 ms and then fails closed, so a reply slower than 30 s can happen only when that read runs near its limit. **Built note:** a `slow` assistant (10,000 ms for each of its two calls) gives 504 `timeout` at CON-11's default attempt limit of 20,000 ms; the T-FLT-01 test sets the limit to 25,000 ms. A person rules on this (implementation-notes, open items).
- No cache of any reply, and of the name list only within the request (IA-12).
- Duplicates: the same request twice gives two replies from the same path and changes nothing.

## 7. Errors

| Situation | Reply |
|---|---|
| Token problems, no client, unknown user, no role, guest | 401 or 403 (problem), refusal entry |
| Hub client on the interface; unapproved assistant | 403, refusal entry |
| Assistant token on any other route | 403, refusal entry (FR-023). **Built difference:** on an elevation route it is 401 `unauthenticated` (the elevation router answers an assistant or unlisted client as an unknown caller; F-008's status is not changed), with the one refusal entry |
| Unlisted method or path | 404, fixed `not_found` problem, refusal entry |
| Body not exactly `{question}`, or wrong length | 400, refusal entry, no echo |
| AI off | 200 `ai_switched_off` |
| Question names an openable person | 200 `ask_in_hub`; nothing sent |
| Assistant faults | F-019's outcomes (`ai_unavailable`, 504, 429, 502), never partial |
| Withheld by F-019 | 200 `answer_withheld` (with an alert when `denied`) |
| Reply above the approved classes | 200 `ask_in_hub` |
| Name list, records store, log or outbox unavailable | 503; no partial answer |

## 8. Modes

One setting per environment, `CON18_MODE` (`data-model.md` §8), using the same package in every mode:
- **Simulated** is the default and the only mode in this build.
- **Sandbox** is refused, naming each missing condition, until a person records NFR-INT-02, NFR-AI-11, NFR-AI-12, E09, location Australia, an AI spend cap and the compliance owner's keeping decision (OI-04).
- **Live** is refused in every simulation environment, and in a client environment without the certification (SIM-CON-09).
- A recorded location outside Australia refuses start in every mode (FR-026).

## 9. Tests

- Contract: T-CTR-01, T-CTR-02, T-CTRD-02.
- Faults: T-FLT-01, T-FLT-02.
- Request id: T-RID-01.
- Data-class filter: T-LEAK-04.
- Modes: T-MODE-01 to T-MODE-03.
- Refusals: T-AUTH-01 to T-AUTH-08 (T-AUTH-08: the two health routes take no token and return no data), T-FLT-03.

Full list: `test-strategy.md`. A person runs the contract tests in sandbox (T-HAND-05). The six hand-off tests are in `sandbox-handoff.md`.

## 10. What the simulation cannot prove

- How the real Microsoft 365 Copilot signs in and calls (OI-02).
- What it does with the reply: rewording, summarising, keeping (OI-04).
- Its processing location (NFR-AI-01).
- Whether it shows the AI mark and the sources.
- The name, icon and tone in Copilot (FS §9.8).
- Real timing.

Each item is in the sandbox hand-off (T-HAND-01 to T-HAND-06; T-HAND-06 is whether Copilot acts on instructions in a reply, R-29-05). Evidence comes only from the sandbox (NFR-INT-11).

## 11. Operations

- No new diagnostic beyond the refusal reasons in the auth log.
- The AI query entries carry `askingAssistant`, so the compliance reviewer can filter on it.
- Production monitoring is F-011's.

## 12. Certification checklist (SIM-CON-09; a named person, before live)

1. Contract tests pass in sandbox (T-HAND-05).
2. NFR-INT-02, NFR-AI-11, NFR-AI-12 and E09 are recorded for each listed assistant.
3. The processing location of each Microsoft 365 Copilot feature used is recorded as Australia.
4. The compliance owner's keeping decision (OI-04) is recorded.
5. An AI spend cap is in force.
6. The approved-assistants list holds only approved assistants.
7. The data-class filter test (T-LEAK-04) passes in sandbox.
8. The name-check limit (OI-08) is accepted by the compliance owner.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `22ad25553853` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | merged F-019 | `333bc75d9e3d` |
