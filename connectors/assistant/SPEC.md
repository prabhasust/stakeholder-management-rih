# CON-11 assistant connector — what it is and how to read it

The approved specification is `specs/019-assistant-connector-and-ai/connector-specification.md` (D11). This file points to it and says where each part lives. Where this code and that specification differ, the code is changed, not the specification; any difference is listed in `specs/019-assistant-connector-and-ai/implementation-notes.md`. `tests/unit/assistant-connector-spec.test.ts` checks that the limits in §6 equal the defaults in `settings.ts`.

- **Target.** SYS-009, the Copilot Studio assistant, through the port `AssistantPort` (`specs/019-assistant-connector-and-ai/contracts/assistant-port.md`). Only the backend-for-frontend calls it; the web app never does.
- **As the user.** Every call carries the signed-in user's delegated token. No secret, key or application permission is held here, and no token, question or answer is logged.
- **Modes.** Simulated (the assistant mock on `https://127.0.0.1:3447`) and sandbox, which is refused until a person records its four conditions. Live is refused. The same code runs in both; only the settings differ.
- **Nothing kept.** One new conversation per question, read to the end and then forgotten: no store, no cache.
- **Not built**: the sandbox source of the user's assistant token (the on-behalf-of exchange for the Power Platform API, architecture §10.4 S7). Only the simulated start (`scripts/simulated-assistant-services.ts`) gives the ask route its services, so in sandbox `POST /api/v1/assistant/questions` answers 503, not `200 ai_unavailable`. F-005 and F-006 record the same gap for their own tokens (`connectors/record-store/SPEC.md`). Who builds it is open: `specs/019-assistant-connector-and-ai/sandbox-handoff.md`, T-OBO-01 (T043).

| File | What it holds |
|---|---|
| `index.ts` | `createAssistantConnector`: the only place the settings, and so the mode, are read; the address, the reachability check and the extra headers for the mode |
| `settings.ts` | The `CON11_*` settings, the §6 limits, and the refusals for live and for sandbox without its six conditions (four of F-019, two of F-020) |
| `assistant-connector.ts` | `askQuestion`, `proposeCaptureFields`, `health`, `capabilities`; the data-class filter before any send; the request limit, the breaker and one retry in a new conversation |
| `conversation-client.ts` | The HTTPS calls (start a conversation, ask in it, send an event into it), TLS 1.2 or higher, https only; reads the whole reply |
| `reply-reader.ts` | Keeps message activities and the write refusal event; drops and counts every other activity |
| `capture-proposal-reader.ts` | F-020: keeps the one `srih.captureProposal` event, projects its value onto the declared properties, validates it, drops and counts the rest |
| `vendor-errors.ts` | Vendor status → failure category, and whether one retry may help (§7) |
| `mapping.ts` | The vendor contract's data classes, the capture proposal schema's data classes, the version of the capture instruction file, and a citation address → a hub record or document |
| `instructions/capture-proposal.md` | F-020: the versioned instructions for the agent's capture topic; the only copy in the code (NFR-AI-10) |
| `port.ts` | The port's types, operations and input limits |

F-020 adds `proposeCaptureFields` (port 1.3.0; `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md`, `connector-specification-update.md`). The assistant mock serves it as rule AST-13 (`mocks/assistant/SPEC.md`).
