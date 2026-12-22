# ADR-F032-02 — CON-04 sends a content-free Teams activity notification through Microsoft Graph

- **Status:** proposed (accepted only by the architect at G3)
- **Requirements driving it:** FR-011, FR-018 to FR-029, FR-031; MS-08, MS-32; SIM-M365-01; CF-19
- **Context:** CON-04 must send one content-free prompt to one hub user, as the service, with no way to post to a
  channel or reach a guest. The mock must copy the same interface (SIM-M365-01).
- **Options considered:**
  1. **Graph v1.0 `sendActivityNotification` to one user** [Confirm], `node:https`, no SDK. Pros: addressed to one user
     only; preview text plus one link fits FR-011; Graph throttling and errors match the other Microsoft connectors.
     Cons: needs an activity type in the hub's Teams app manifest and a Graph permission not yet registered (OI-01).
  2. A bot's proactive chat message. Cons: needs Azure Bot Service (a new service, P15), a conversation store and a
     wider footprint. Cost: a new Azure resource.
  3. A Graph chat message. Cons: chat creation and a wider permission (MS-08); a chat thread keeps text outside the hub.
- **Decision:** option 1, with the slice in `contracts/teams-activity-graph.openapi.yaml`, read by CON-04's contract
  tests and the mock. The body carries only the kind words (an enum) and the fixed list link (setting `CON04_LIST_LINK`).
- **Consequences:** security: the connector refuses non-hub recipients before calling; the data-class filter passes
  `general` only, plus the recipient id (OI-02). Lock-in: Graph, already `adopt`. The [Confirm] facts (DEC-F032-15) are
  checked by a person before the first sandbox run; the parity run corrects the mock (CF-22).
- **Reversal:** swap the adapter behind `TeamsNotificationPort` (IA-02); callers do not change.
- **Sources:** SIM v1.5 §3.2, §5.16; m365-power-platform-guardrails 2.7.0; technology-radar 2.7.0.
