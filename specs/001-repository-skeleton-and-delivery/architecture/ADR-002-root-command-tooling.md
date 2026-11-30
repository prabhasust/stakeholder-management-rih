# ADR-002 - Root command tooling

- **Status:** proposed
- **Requirements:** FR-003, FR-004, FR-005
- **Context:** Developers need consistent local and CI checks.
- **Options:** npm scripts; Make targets; standalone shell scripts; separate area tools.
- **Decision:** Prefer one root command runner; pin exact implementation and versions at G3.
- **Consequences:** One discoverable root manifest and consistent pipeline reuse.
- **Reversal:** Replace the runner while preserving command behavior.
- **Sources:** F-001 brief; technology radar; NFR-ARC-05.
