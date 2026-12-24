# Exact deltas to other features' contracts and shared code (F-029)

**Ready for review (G3).** These are the deltas behind CR-F029-01 to CR-F029-08 (`../architecture/change-requests.md`). Identifiers match `../data-model.md`. Nothing here lowers a data-class label or removes a value.

## D1. F-019 ask path (CR-F029-01) — `services/bff/src/assistant/ask-route.ts`

```text
export async function readAiSwitchAsUser(...)          // was module-private; signature unchanged

interface InterfaceStep {                                // new, optional member of AskRouteDependencies
  askingAssistant: string;                               // client id from VerifiedClaims.azp (CLIENT_ID shape)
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
| `ai-query-entry.ts` `eventDetailOf` | `door=` is `subject.door` when F-020's `subject` is set (unchanged), else `assistant-interface` when `askingAssistant` is present, else `assistant`; adds `;askingAssistant=<id>` (`:59-62`) |
| F-019 `data-model.md` §1 | row `ask_in_hub` (as F-029 `data-model.md` §1) |
| F-019 `data-model.md` §5 | field `askingAssistant`; door `assistant-interface` |

## D3. Sign-in check (CR-F029-03) — `services/bff/src/auth/`

| File | Delta |
|---|---|
| `token-verifier.ts` `VerifiedClaims` | **No change**: `azp?: string` is already there (F-039, `token-verifier.ts:41`) |
| `jose-token-verifier.ts` `readClaims` | **Observed** (`:134-146`): keeps `azp` only. Adds `appid` when `ver` is `1.0`; a value that does not match F-039's `CLIENT_ID` pattern is dropped (then IFC-04 refuses) |
| `caller-application.ts` | adds `clientClassOf(azp, lists)` → `hub` \| `power-app` \| `approved-assistant` \| `unlisted` \| `none`, using the same `CLIENT_ID` pattern. `callerApplicationOf` is **unchanged**. `power-app` is decided by F-039's list, so a Power App client is never read as an assistant |
| `server.ts` `handleApi` | after `decideAuthOutcomeWithCaller` and **before** F-039's step (`:639-662`): when the profile has `hubClientIds` (1.5.0), `none` → 401 `token_client_missing`. On a route outside `/api/v1/assistant-interface/`: `approved-assistant` or `unlisted` → 403 `assistant_client_elsewhere`. On the interface: `hub` or `power-app` → 403 `hub_client_on_interface`. Logged by `logRefusal` as F-039's refusal is (`:657-660`) |
| `server.ts` elevation authenticator | **Observed** (`:572-578`): `authenticate` calls `decideAuthOutcomeWithCaller` and nothing of F-039's step, so an assistant token would pass on the elevation routes. The same class step is added inside `authenticate` (an assistant or unlisted client returns no caller, so the elevation route answers as for an unknown caller); T-AUTH-04 includes an elevation route |
| `RefusalReason`, `LogReason` | add `token_client_missing`, `assistant_client_elsewhere`, `hub_client_on_interface`, `assistant_not_approved`, `operation_not_offered` |
| `server.ts` `apiRouteOf` | gains `assistant-interface-ask` and `assistant-interface-operations`; any other path under `/api/v1/assistant-interface/` → `operation_not_offered` 404 (a fixed `not_found` problem, declared in the contract, G3 round 1), logged. **Observed**: a path that no route matches is answered before the token step (`:628-635`, as F-026's `isUnderAccountabilityBase` does), so this 404 needs no token and tells a caller only that the path is not offered. the shared `sendNotFound` is bodyless and writes no entry (`:495-499`), so for the interface prefix F-029 sends `sendProblem(…, "not_found")` and adds one refusal entry that names nobody (the `logRefusalBeforeQuestion` pattern) |
| `server.ts` health routes | **Unchanged and exempt**: `/health/live` and `/health/ready` are answered in `route()` before `handleApi` (`:1211-1212`) and carry no token (T-AUTH-08) |

The problem bodies are unchanged: `not_signed_in` (401) and `not_allowed` (403), with the existing titles. The reason is written to the auth log and the access log, never to the body.

## D4. Environment profile 1.4.0 → 1.5.0 (CR-F029-04) — `specs/010-web-app-shell/contracts/environment-profile.schema.json`

```json
"schemaVersion": { "enum": ["1.1.0", "1.2.0", "1.3.0", "1.4.0", "1.5.0"] },
"identity": { "properties": {
  "hubClientIds": { "type": "array", "minItems": 1, "maxItems": 10, "uniqueItems": true,
                    "items": { "$ref": "#/$defs/clientId" }, "x-data-class": "general" } } },
"assistantInterface": { "type": "object", "additionalProperties": false, "required": ["approvedAssistants"],
  "properties": { "approvedAssistants": { "type": "array", "maxItems": 10,
    "items": { "type": "object", "additionalProperties": false, "required": ["clientId", "name"],
      "properties": { "clientId": { "$ref": "#/$defs/clientId" },
                      "name": { "type": "string", "pattern": "^[a-z0-9-]{1,64}$" } } } } },
  "x-data-class": "general" },
"$defs": { "clientId": { "type": "string", "pattern": "^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$" } }
```

- `clientId` uses the pattern of F-039's `CLIENT_ID` (`caller-application.ts`), not `format: uuid`: the profile's `webClientId` is any string of 1 to 64 characters, and F-039's Power App client is not a GUID (**Observed**). A GUID passes the pattern.
- **`hubClientIds` has no default and is required in a 1.5.0 profile** (G3 ruling 3), by an `if schemaVersion = 1.5.0 then identity.required += hubClientIds` rule in the schema, in the same style as the existing version conditionals (`environment-profile.schema.json:203-211`). The loader also refuses a list that lacks `identity.webClientId`.
- The loader refuses a profile in which an approved `clientId` is also in `hubClientIds`, or appears twice, with one plain sentence naming the setting path and never the value. `hubClientIds` and `assistantInterface` are allowed only from 1.5.0 (the same conditional style as `trustStrip`, which is allowed only in 1.4.0).
- `CON20_POWER_APP_CLIENT_IDS` is read from the environment by F-039, not from the profile, so the profile loader cannot check an approved id against it. The check is made at start where both are known (`start-backend.ts:149`), and a clash refuses the start (T-AUTH-06).

## D5. Identity mock (CR-F029-05)

| File | Delta |
|---|---|
| `mocks/identity/test-token-routes.ts` allowed fields | add `clientId` (a client id of F-039's `CLIENT_ID` shape; must be `webClientId` or in `assistant-clients.json`, else 400) and `omitClient` (boolean). Both sit beside F-039's `clientApp` (`REQUEST_FIELDS`, `:7`); `clientApp` with either is 400. The identity mock contract `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` (**Observed** 1.2.0, F-039) moves to 1.3.0 with the two fields |
| `mocks/identity/token-claims.ts` `UserTokenOptions` | `clientId?: string; omitClient?: boolean` → `azp` |
| `mocks/identity/assistant-clients.json` (new) | `[{clientId: …c1, name: "assistant-client-mock-a"}, {…c2, "assistant-client-mock-b"}, {…c8, "copilot-stand-in"}, {…c9, "local-agent-stand-in"}]` |

## D6. Ring-fencing and probe (CR-F029-06)

As `../data-model.md` §10.

## D7. Started system (CR-F029-07)

- `served-contracts.ts` `SERVED_CONTRACTS`: `{path: "specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml", servedBy: "backend", feature: "F-029"}`. The door inventory calls both operations of the contract's own paths (`askOnBehalfOfUser`, `listOperations`). The two health routes are the BFF's, are not paths of this contract, and are checked by T-AUTH-08. **Observed**: `SERVED_CONTRACTS` holds 30 entries today (F-039's is the newest) and the guard fails when a contract under `specs/` is missing from the list, so the entry is needed.
- `system-definition.ts`: part `assistant-client` (readiness: seed `sys-018` loaded, `assertSeedPackVersion`) in place of the generic `mock-SYS-018` part. No port: the client listens on nothing.
- `package.json` scripts: `"assistant-client": "tsx mocks/assistant-client/run.ts"`; `generate:api-types` adds the interface contract → `mocks/assistant-client/interface-types.ts`. **No dependency is added or changed**; `package-lock.json` is unchanged.

## D8. Generator (CR-F029-08)

As `../data-model.md` §9. `generate-pack.ts:336` calls `attachCon18QuestionSet` in place of `attachWriteAttempts`. `derive-seeds.ts` is unchanged. Reconcile adds `PL-CON18-COUNTS` (the FR-017 figures) beside `PL-WRITE-CON-18`.

## Sources used

As `../architecture/change-requests.md`.
