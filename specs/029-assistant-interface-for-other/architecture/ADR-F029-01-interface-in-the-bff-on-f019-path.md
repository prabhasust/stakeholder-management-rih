# ADR-F029-01: The assistant interface (CON-18) is a BFF module on F-019's one checked path, with a reply-class step

**Status:** Proposed (G3). **Owner:** architect; security lead for the data-class step. **Date:** 2026-12-20.

## Context

FR-001 says every question from another assistant passes through the same checked path as the Ask pane. FR-007 adds a step that F-019's route does not have: a reply holding a class not approved for SYS-018 (catalogue `data_classes: ["general", "sensitive"]`) is replaced by `ask_in_hub`. FR-024 asks for one place for the mapping from F-019's reply to the interface's reply. CON-18 is inbound ("the assistant calls the hub"), and the hub never calls the other assistant (FR-011). **Observed**: `askAssistant(dependencies, call)` (`services/bff/src/assistant/ask-route.ts:119`) is the whole F-019 path: switch, connector, source check and one AI query entry written in `finish`.

## Decision

1. CON-18 is the folder `services/bff/src/assistant-interface/`, which is production code kept apart from the mock (SIM-CON-07). It holds:
   - `interface-route.ts`: IFC-06 to IFC-12;
   - `reply-class.ts`: RCL-01 to RCL-09, a pure function;
   - `name-check.ts`: NCK-01 to NCK-05;
   - `reply-mapping.ts`: the one mapping (FR-024);
   - `interface-messages.ts`;
   - `settings.ts`: the `CON18_*` mode settings;
   - `operations.ts`: the fixed list of operations.
2. It calls `askAssistant` with a new optional `interfaceStep` (CR-F029-01). The class step runs inside F-019's route after the source check and before the entry is written. There is therefore still **one** AI query entry per question, with the final outcome (FR-015), and no second path to the assistant.
3. The question name check (IFC-10) and the body check (IFC-08) run before `askAssistant`. A question naming an openable person never reaches CON-11. A body that is not exactly `{question}` is a refused request, not a question.
4. It is served by the BFF at `/api/v1/assistant-interface/` with its own contract, `assistant-interface.openapi.yaml` 1.0.0. That contract is the new public API that OI-05 names.

## Consequences

- The Ask pane's behaviour is unchanged when no `interfaceStep` is passed. F-019's and F-028's route tests prove it without changes.
- Same user and same question give the same F-019 reply before the class step. IT-16 parity is therefore structural for `general` and `sensitive` answers, and T-ASK-01 tests it.
- The class step can only replace an `answered` body with `ask_in_hub`. It cannot add content or turn a withheld answer into an answer.
- CON-18 has no outbound adapter. SIM-CON-05 (time limits and retries) is CON-11's (spec coverage table).
- The BFF grows by one route group. No new service, process, port or package.

## Alternatives considered

- **A separate service in front of the BFF**: a second process, a second token check and a second path to keep in step with F-019. Rejected (P3, simplest approved solution).
- **Filtering after `askAssistant` returns**: the entry would already be written as `answered`, so the record would say a reply was delivered when it was not. A second entry would break "exactly one". Rejected.
- **A copy of the ask route for the interface**: two paths that drift. Rejected (FR-001 "the same checked path").

## Sources

F-029 spec FR-001, FR-007, FR-015, FR-024, OI-05 (`0e69d7cda069`); F-019 `ask-route.ts` (`397e550e46f4`); catalogue SYS-018 (`22ad25553853`); SIM-CON-05, SIM-CON-07 @ SIM v1.5 (`8c40d051c99b`).
