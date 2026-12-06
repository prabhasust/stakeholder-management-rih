# ADR-F028-03: Suggested questions are a hub setting read through a new route

**Status:** Proposed (G3). **Owner:** architect. **Date:** 2026-12-06.

## Context

The Ask pane shows suggested questions (DR S16; FR-002). Q5 (assumed - pending review) holds them as a hub setting so a client's wording is not code (BI-02, D9, P16), changed only through settings that already exist. **Observed**: the web app reads no settings route; `GET /api/v1/access/settings` is for the hub administrator only and returns access settings; F-006's settings `PUT` accepts only the seven access keys.

## Decision

1. A setting row `assistant.suggestedQuestions` in F-005's `srih_setting` table (no schema change): a JSON array of 1 to 5 questions, each 1 to 2,000 characters.
2. A new public route, `GET /api/v1/assistant/suggested-questions` (`contracts/ask-pane-bff.openapi.yaml` 1.0.0), open to any hub role, reads the row as the user, and answers `{questions: [...]}`. An unreadable value gives an empty list and a payload-free diagnostic (fail safe: product wording, not an access rule). A store failure gives `503`.
3. No route changes the row. It is changed by the generator in the simulated pack, and in a client environment by a person with rights on the setting table until F-034's administration screen (DEC-F028-04).

## Consequences

- A new public interface: this ADR and the contract file are its G3 record (AGENTS.md: public API changes need an ADR and a G3 change request; the route is new in F-028's own contract, so it changes no other feature's file).
- The client's suggested wording can change without a release.
- One extra call when the pane opens. It is small, read as the user and not cached (IA-12).

## Alternatives considered

- **Built into `web-settings.ts`**: client wording in code (P16).
- **Widen `GET /api/v1/access/settings` to all roles**: exposes access rules; mixes two concepts.
- **Add the list to `GET /api/v1/ai/switch`**: mixes two concepts in one reply; F-019's contract would change for no AI-control reason.
- **Widen F-006's `PUT` to accept this key**: builds a change path Q5 says not to build; F-034 owns administration.

## Sources

F-028 spec FR-002, Q5; `services/bff/src/api/access-settings-routes.ts:109` (observed); F-019 contract 1.1.0 (`1433c853b74f`); BI-02, D9 @ BI 1.0 and FS v1.5.
