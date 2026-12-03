# ADR-005 — One shared module, `packages/security-domain`

- **Status:** proposed
- **Requirements driving it:** FR-001 to FR-008, FR-012, FR-016, FR-018 to FR-021; BE-03, BE-04; constitution P3
- **Context:** The backend-for-frontend (submit, end early, report) and the background service (reconcile, forward, dispatch) apply the same elevation and event rules. F-006 and F-009 will call the event sender and the active check.
- **Options considered:** rules in `services/bff` imported by `services/background` (one service importing another's internals); a new `services/security` service (a deployable with no requirement, BE-01); a shared package (chosen).
- **Decision:** `packages/security-domain/` holds the rules and the ports. It imports no connector, mock, HTTP or vendor module. Services wire the connector adapters into the ports. `tsconfig.json` includes `packages/**/*.ts`. Its public surface for other features: `hasActiveElevation`, `openedBy`, `SecurityEventSender`, `buildSecurityEvent`, `applyDocumentLabels`.
- **Consequences:** One place to read and test the access-critical rules. dependency-cruiser's `domain-imports-nothing-outward` rule covers `services/*/src/domain`; a matching rule for `packages/security-domain/src` is proposed for the architect to add to `.dependency-cruiser.cjs` (human-owned).
- **Reversal:** move the folder into a service; imports change, rules do not.
- **Sources:** standards README 2.7.0 layout; backend-service-standard 2.7.0.
