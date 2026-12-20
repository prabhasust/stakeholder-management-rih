# G3 change requests: F-029

**Ready for review.** Each change request is additive and is decided at G3 by the architect. The owner of the changed artefact accepts the built change at G5. Exact deltas are in `../contracts/changes-to-other-features.md`. For every change, a contract or behaviour test is written first and fails against the current files before the change is made (`test-strategy.md`, T-CTRD-01). Under WVR-001 the product owner holds the architect role until 2027-03-31. Spec OI-05 asks for an ADR and a G3 change request for three things: the AI query entry, the new public API and the refusal on every other route. They are ADR-F029-01 to ADR-F029-03 with CR-F029-01 to CR-F029-04.

| CR | Changes (owner feature) | Why (requirement) | ADR | Breaking? |
|---|---|---|---|---|
| CR-F029-01 | F-019 `services/bff/src/assistant/ask-route.ts`: export `readAiSwitchAsUser`; add an optional `interfaceStep` to `AskRouteDependencies`. It holds `askingAssistant` and `classifyAnswered(view, sourceFacts) → "send" \| "ask_in_hub"`. The step runs after the source check and before `finish`, and the source check returns the facts it read (table, kind, scope, sensitivity, title) to it. Without `interfaceStep` the Ask pane's behaviour is byte-for-byte unchanged | FR-001, FR-007, FR-013, FR-015 (one path, one entry) | ADR-F029-01 | No |
| CR-F029-02 | F-019 AI query entry and outcomes: `AiOutcome` adds `ask_in_hub`; `resultsOf` puts it in the denied/refused group; `AiQueryEntry.askingAssistant` is optional; the access-log `detail` and event `detail` gain `askingAssistant=<clientId>`; the event `door=assistant-interface` for the interface. F-019 `data-model.md` §1 and §5 rows are added | FR-015, Q4, OI-05 | ADR-F029-03 | No (additive value; Ask pane entries unchanged) |
| CR-F029-03 | F-004 sign-in check for every BFF route: `VerifiedClaims.azp` (from `azp`, or `appid` in a version 1 token); new step IFC-04 (client class) in `auth-decision.ts`; new refusal reasons `token_client_missing` (401), `assistant_client_elsewhere` (403), `hub_client_on_interface` (403), `assistant_not_approved` (403) and `operation_not_offered` (404) in `RefusalReason` and the auth log `LogReason`; refusals logged through the existing `refuse()` and `logRefusal()` | FR-005, FR-010, FR-023, Decision SF1 B3 | ADR-F029-02 | **Behaviour change** on every route: a token with no verifiable client, which no current client sends (**Observed**: the identity mock sets `azp` on every user token, `token-claims.ts:54`), is now refused |
| CR-F029-04 | F-010 environment profile schema **1.4.0 → 1.5.0**: optional `identity.hubClientIds` (defaults to `[webClientId]`) and optional `assistantInterface.approvedAssistants` (absent means empty); loader `environment-profile.ts` accepts `1.5.0`; `simulated-local.json` fixture moves to 1.5.0 with the two mock identities | FR-010, FR-023, G2 ruling 1 | ADR-F029-02 | No (1.4.0 profiles still load; no assistant is approved by them) |
| CR-F029-05 | F-004 identity mock: `test-tokens` accepts optional `clientId` (the web client or one of `mocks/identity/assistant-clients.json`) and `omitClient`; `signUserAccessToken` takes the client from `UserTokenOptions.clientId` (defaults to the web client). The authorization-code flow is unchanged | FR-016, FR-023 | ADR-F029-02 | No |
| CR-F029-06 | F-006 `tests/security/ring-fencing-surfaces.ts` (`builtBy` gains `"F-029"`, new surface `assistant-interface`); F-043 probe: `DoorId` gains `assistant-interface` (`data/synthetic/simulation-cast.ts:15`), a door adapter in `probe.ts`, and `NOTHING_GIVEN` gains `ask_in_hub` | FR-008 | — | No |
| CR-F029-07 | F-013 started system: `scripts/local-system/served-contracts.ts` lists `specs/029-…/contracts/assistant-interface.openapi.yaml` (served by the BFF); `system-definition.ts` replaces the readiness-only `mock-SYS-018` part with the `assistant-client` part (seed loaded, pack version checked); `package.json` adds script `assistant-client` (`tsx mocks/assistant-client/run.ts`) and adds the new contract to `generate:api-types`. No dependency changes | FR-016, FR-024, P10 | — | No |
| CR-F029-08 | F-003, F-048 and F-019 generator: `attachWriteAttempts` becomes `attachCon18QuestionSet` (20 items, data-model §9.1); delivery markers (§9.3); answer-key `SYS-018`, `replyDataClass`, `ask_in_hub` and tests `T-C18-*` (§9.4); `sys-009` additions (§9.5); `generated/con18-class-cases.json` (§9.6); new pack version; all 25 seeds re-derived; `reconciliation/local-required-values.json` keeps `PL-WRITE-CON-18` and adds the CON-18 counts | FR-017 to FR-021 | — | No (seed consumers read by version) |

**Not changed** (spec Q6): F-019's `assistant-bff.openapi.yaml` (1.2.0) and F-028's contracts. F-019's route keeps its labels and behaviour. The connector CON-11, the assistant mock's rules and its routes are unchanged. Only its seed grows (CR-F029-08).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `services/bff/src/assistant/ask-route.ts` | merged | `acd77583c8cd` |
| `services/bff/src/assistant/ai-query-entry.ts` | merged | `0ea1c5cc0678` |
| `services/bff/src/assistant/answer-view.ts` | merged | `6f6c9701efd0` |
| `services/bff/src/auth/auth-decision.ts` | merged | `622f74a9f142` |
| `services/bff/src/auth/token-verifier.ts` | merged | `2dcaa00943a0` |
| `specs/010-web-app-shell/contracts/environment-profile.schema.json` | 1.4.0 | `72c457524c22` |
| `mocks/identity/token-claims.ts` | merged | `63c4154323b8` |
| `mocks/ring-fence-probe/door-registry.ts` | merged | `4c14ee83d158` |
| `tests/security/ring-fencing-surfaces.ts` | merged | `51da56668bbe` |
| `scripts/local-system/served-contracts.ts` | merged | `5b3e9c65cf63` |
| `data/synthetic/assistant-answer-key.ts` | pack 2.10.0 | `40cbecb6d749` |
