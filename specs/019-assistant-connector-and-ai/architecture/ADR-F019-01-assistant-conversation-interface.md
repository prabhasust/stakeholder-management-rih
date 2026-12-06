# ADR-F019-01: CON-11 and the assistant mock copy the Copilot Studio conversation interface, one conversation per question

**Status:** Proposed (architect, G3). **Date:** 2026-12-05. **Source:** FR-001, FR-006, FR-012, FR-026; SIM-CON-03, SIM-MCK-01, SIM-M365-01; SYS-009 `acts_as`; research R-01, R-02.

**Context.** The hub must ask SYS-009 as the signed-in user, keep no conversation, and test the same calls against a mock with the same addresses and fields.

**Decision.** Use the Power Platform API conversation interface of a published Copilot Studio agent, called with the user's delegated token (on behalf of the user from the BFF): `startConversation`, then `askInConversation` with one message; read the server-sent reply to its end. A new conversation for every question and every retry. One contract file (`contracts/assistant-copilot-studio.openapi.yaml`) is read by `connectors/assistant/` and `mocks/assistant/`. HTTP with `node:https`; no SDK package. Every vendor detail is **[Confirm]** (DEC-F019-10).

**Consequences.** Two calls per question (inside the 28,000 ms budget). No conversation id is stored. If the confirmed interface differs, the contract gets a new version and both sides change together (IA-14). Direct Line (a channel secret, not the user) and the Agents SDK package are not used.
