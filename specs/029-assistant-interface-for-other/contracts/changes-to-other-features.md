# Exact deltas to other features' contracts and shared code (F-029)

**Ready for review (G3).** These are the deltas behind CR-F029-01 to CR-F029-08 (`../architecture/change-requests.md`). Identifiers match `../data-model.md`. Nothing here lowers a data-class label or removes a value.

## D1. F-019 ask path (CR-F029-01) — `services/bff/src/assistant/ask-route.ts`

```text
export async function readAiSwitchAsUser(...)          // was module-private; signature unchanged

interface InterfaceStep {                                // new, optional member of AskRouteDependencies
  askingAssistant: string;                               // GUID from VerifiedClaims.azp
  classifyAnswered(view: AnsweredView, facts: SourceFact[]): "send" | "ask_in_hub";
}
interface SourceFact { kind: "record" | "document"; table?: string; scope?: string; sensitivity?: string; title: string; id: string }
```

- `classifyAnswered` runs only when F-019's path has reached `answered`, after SCK-01 to SCK-07 have passed. When it returns `"ask_in_hub"`, the route's result is `{kind: "answer", body: {outcome: "ask_in_hub", requestId}}`. `finish` then writes the entry with `aiOutcome=ask_in_hub`, the logged sources and `askingAssistant`.
- When `interfaceStep` is absent, nothing differs. The existing F-019 and F-028 route tests must pass unchanged; that is the regression proof.
- The `ask_in_hub` body reaches only the interface's `reply-mapping.ts`. The Ask pane's route never produces it, because the pane passes no `interfaceStep`.

## D2. F-019 AI query entry (CR-F029-02)

| File | Delta |
|---|---|
| `answer-view.ts` `AiOutcome` | `\| "ask_in_hub"` |
| `answer-view.ts` `resultsOf` | `ask_in_hub` → event `denied`, entry `refused` (same group as `declined`) |
| `answer-view.ts` `AnswerOutcome` | **unchanged**: `ask_in_hub` is not an Ask pane outcome. The interface's own type `InterfaceOutcome` adds it |
| `ai-query-entry.ts` `AiQueryEntry` | `askingAssistant?: string` |
| `ai-query-entry.ts` access-log `detail` | `aiOutcome=<x>` + (`;askingAssistant=<id>` if present) |
| `ai-query-entry.ts` `eventDetailOf` | `door=` is `assistant-interface` when `askingAssistant` is present, else `assistant`; adds `;askingAssistant=<id>` |
| F-019 `data-model.md` §1 | row `ask_in_hub` (as F-029 `data-model.md` §1) |
| F-019 `data-model.md` §5 | field `askingAssistant`; door `assistant-interface` |

## D3. Sign-in check (CR-F029-03) — `services/bff/src/auth/`

| File | Delta |
|---|---|
| `token-verifier.ts` `VerifiedClaims` | `azp?: string` |
| `jose-token-verifier.ts` `readClaims` | keeps `azp`, or `appid` when `ver` is `1.0`; a value that is not a GUID is dropped (then IFC-04 refuses) |
| `auth-decision.ts` | after the scope step: `clientClassOf(claims, profile)` → `hub` \| `assistant` \| `none`. `none` → 401 `token_client_missing`. On a route outside `/api/v1/assistant-interface/`: `assistant` → 403 `assistant_client_elsewhere`. On the interface: `hub` → 403 `hub_client_on_interface` |
| `RefusalReason`, `LogReason` | add `token_client_missing`, `assistant_client_elsewhere`, `hub_client_on_interface`, `assistant_not_approved`, `operation_not_offered` |
| `server.ts` | `apiRouteOf` gains `assistant-interface-ask` and `assistant-interface-operations`; any other path under `/api/v1/assistant-interface/` → `operation_not_offered` 404 (no body), logged. Elevation routes (`/bff/v1/…`) pass through the same client-class step (`server.ts:291-297` uses the same decision) |

The problem bodies are unchanged: `not_signed_in` (401) and `not_allowed` (403), with the existing titles. The reason is written to the auth log and the access log, never to the body.

## D4. Environment profile 1.4.0 → 1.5.0 (CR-F029-04) — `specs/010-web-app-shell/contracts/environment-profile.schema.json`

```json
"schemaVersion": { "enum": ["1.1.0", "1.2.0", "1.3.0", "1.4.0", "1.5.0"] },
"identity": { "properties": {
  "hubClientIds": { "type": "array", "minItems": 1, "maxItems": 10, "uniqueItems": true,
                    "items": { "type": "string", "format": "uuid" }, "x-data-class": "general" } } },
"assistantInterface": { "type": "object", "additionalProperties": false, "required": ["approvedAssistants"],
  "properties": { "approvedAssistants": { "type": "array", "maxItems": 10,
    "items": { "type": "object", "additionalProperties": false, "required": ["clientId", "name"],
      "properties": { "clientId": { "type": "string", "format": "uuid" },
                      "name": { "type": "string", "pattern": "^[a-z0-9-]{1,64}$" } } } } },
  "x-data-class": "general" }
```

The loader refuses a profile in which an approved `clientId` is also in `hubClientIds`, or appears twice, with one plain sentence naming the setting path and never the value. `assistantInterface` is allowed only from 1.5.0.

## D5. Identity mock (CR-F029-05)

| File | Delta |
|---|---|
| `mocks/identity/test-token-routes.ts` allowed fields | add `clientId` (GUID; must be `webClientId` or in `assistant-clients.json`, else 400) and `omitClient` (boolean) |
| `mocks/identity/token-claims.ts` `UserTokenOptions` | `clientId?: string; omitClient?: boolean` → `azp` |
| `mocks/identity/assistant-clients.json` (new) | `[{clientId: …c1, name: "assistant-client-mock-a"}, {…c2, "assistant-client-mock-b"}, {…c8, "copilot-stand-in"}, {…c9, "local-agent-stand-in"}]` |

## D6. Ring-fencing and probe (CR-F029-06)

As `../data-model.md` §10.

## D7. Started system (CR-F029-07)

- `served-contracts.ts` `SERVED_CONTRACTS`: `{path: "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml", servedBy: "backend", feature: "F-029"}`. The door inventory calls both operations.
- `system-definition.ts`: part `assistant-client` (readiness: seed `sys-018` loaded, `assertSeedPackVersion`) in place of the generic `mock-SYS-018` part. No port: the client listens on nothing.
- `package.json` scripts: `"assistant-client": "tsx mocks/assistant-client/run.ts"`; `generate:api-types` adds the interface contract → `mocks/assistant-client/interface-types.ts`. **No dependency is added or changed**; `package-lock.json` is unchanged.

## D8. Generator (CR-F029-08)

As `../data-model.md` §9. `generate-pack.ts:336` calls `attachCon18QuestionSet` in place of `attachWriteAttempts`. `derive-seeds.ts` is unchanged. Reconcile adds `PL-CON18-COUNTS` (the FR-017 figures) beside `PL-WRITE-CON-18`.

## Sources used

As `../architecture/change-requests.md`.
