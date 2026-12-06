# ADR-F019-05: A write refusal is the agent's `srih.writeRefused` event; every other action request is dropped

**Status:** Proposed (architect; F-028 configures the agent topic). **Date:** 2026-12-05. **Source:** FR-021, FR-022; FS-ASK-06, BRU-02, BRU-12; SF1 item 5; research R-07.

**Decision.** CON-11 returns `write_refused` only when the reply holds an event activity named `srih.writeRefused`. It drops every other non-message activity (invoke, other events, handoff), suggested actions and card actions, counts them in its payload-free diagnostic, and never acts on them. The hub never reads intent from question or answer text. The assistant mock sends the same event for the five write-attempt questions.

**Consequences.** F-028 must give the agent a change-request topic that emits this event (cross-feature need, `plan.md`). Until it does, a real change request gets whatever the agent replies; the hub still carries out nothing (FR-021).
