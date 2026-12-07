# ADR-F028-02: The assistant's configuration is a hub-owned, versioned file that a person loads

**Status:** Proposed (G3). **Owner:** architect; product owner for the instructions' wording. **Date:** 2026-12-06.

## Context

NFR-AI-10 asks for the assistant's prompts, topics and settings under version control, with "repository evidence". F-019 OI-11 and its certification checklist (F-019 connector specification §12) need a reviewable statement that the agent has no tools, actions or connectors except the refusal topics, that hidden fields are out of its knowledge, that web search is off and that prompts are versioned. F-028 FR-018 to FR-022 restate these. AGENTS.md forbids signing in to a client tenant and deploying, so no agent can be exported from or loaded into Copilot Studio here. No approved source gives the vendor's export format (**[Confirm]**, DEC-F028-09).

## Decision

1. One file, `assistant/hub-assistant.configuration.yaml`, holds the assistant's presentation, instructions, three authored topics and the platform's system topics that may be on (escalation and hand-off to a person off), knowledge sources with excluded columns and record filters, web search (off), the model's own general knowledge (off), the model and its provider (Microsoft) and processing location, tools, actions and connectors (none), cross-region data movement (off), the features it uses with their processing location ("to-record" until a person records "Australia"), and its transcript setting (90 days; SRIH Compliance Reviewer only; reads logged).
2. `contracts/assistant-configuration.schema.json` fixes the safe values as constants (`webSearch: false`, `tools: []`, `crossRegion: false`, `retentionDays: 90`, and so on), so a change that weakens one fails validation.
3. `assistant/CHANGELOG.md` records each version with the file's SHA-256; a test fails if the newest entry's hash is not the file's hash. Every change is therefore a reviewed pull request with a version, and a release names the version in use in its release notes (FR-018).
4. A test checks that each included Dataverse table's excluded columns cover every hidden column found by the pack's one hidden-column rule (R-11).
5. Nothing in the hub reads the file at run time. A person translates it into the Copilot Studio agent in the sandbox and records, in `vendorSettings`, the vendor setting used for each field.

## Consequences

- Reviewers check Story 5 scenarios 1 to 7 against one file (SC-013).
- The real agent can drift from the file. The sandbox hand-off (FR-023) makes a person compare the two before each sandbox run, and the certification checklist does so before live.
- The file is product configuration, client-neutral: library addresses are setting keys, not tenant addresses (P16).

## Alternatives considered

- **A Copilot Studio solution export in the repository**: the format is unconfirmed and there is no tenant to export from.
- **Prose only**: not checkable by a test; weakening a rule would pass review unnoticed.
- **Have the mock read the file**: the mock answers by script from its seed (SIM §5.16); coupling them adds no evidence about the real agent.

## Sources

F-028 spec FR-018 to FR-022, Story 5; NFR-AI-10, NFR-AI-04, NFR-AI-01, NFR-AI-13 @ NFR v1.5 (`aa7beebf95af`); F-019 connector specification §10, §12 (`fb18afe84423`); MS-27 @ M365 guardrails 2.7.0 (`8e4df2fc3e55`).
