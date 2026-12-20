# Data model: Assistant interface for other assistants (F-029)

**Ready for review (G3).** Every identifier here is spelled the same way in `plan.md`, `contracts/assistant-interface.openapi.yaml` and `contracts/changes-to-other-features.md`. Labels: **Source** (with id), **Proposal** (approving G3 confirms it), **Assumption**, **Observed** (checked in this checkout on 2026-12-20).

F-029 adds **no hub table and no column**. It keeps no question or answer text anywhere (FR-015, Decision SF1 Q5). It adds:
- one route group (2 operations);
- one outcome value, `ask_in_hub`;
- one field on the AI query entry, `askingAssistant`;
- one claim read from the token, `azp`;
- two lists in the environment profile;
- one mode setting group, `CON18_*`;
- one reply-class rule (RCL), one name check (NCK) and one set of order-of-check steps (IFC);
- the CON-18 seed shape, delivery markers, answer-key entries and the assistant client mock's run record.

## 1. Outcomes through the interface

F-019 `data-model.md` §1, as extended by F-028 (`declined`), is the only outcome list. F-029 adds the `ask_in_hub` row (ADR-F029-03, CR-F029-02). Every other row is unchanged and is repeated here so that the interface's messages (§3) can be checked against it.

| `outcome` / problem | HTTP | Logged `aiOutcome` | Access-log `outcome` | Event `result` | Permission alert | Message (§3) | AI query entry? |
|---|---|---|---|---|---|---|---|
| `answered` | 200 | `answered` | `allowed` | `allowed` | no | — (answer body) | yes |
| `no_sources_found` | 200 | `no_sources_found` | `allowed` | `allowed` | no | `IMSG-NO-SOURCES` | yes |
| `answer_withheld` | 200 | `denied` or `withheld_unapproved_source` | `refused` | `denied` | `denied` only | `IMSG-WITHHELD` | yes |
| `write_refused` | 200 | `refused` | `refused` | `denied` | no | `IMSG-WRITE-REFUSED` | yes |
| `declined` | 200 | `declined` | `refused` | `denied` | no | `IMSG-DECLINED` | yes |
| `ai_switched_off` | 200 | `ai_switched_off` | `refused` | `denied` | no | `IMSG-AI-OFF` | yes |
| `ai_unavailable` | 200 | `ai_unavailable` | `failed` | `failed` | no | `IMSG-AI-UNAVAILABLE` | yes |
| **`ask_in_hub`** (new) | 200 | **`ask_in_hub`** | `refused` | `denied` | no | `IMSG-ASK-IN-HUB` | yes |
| problem `throttled` (assistant) | 429 + `Retry-After` | `throttled` | `failed` | `failed` | no | problem body | yes |
| problem `timeout` | 504 | `timeout` | `failed` | `failed` | no | problem body | yes |
| problem `bad_data` (assistant reply) | 502 | `bad_data` | `failed` | `failed` | no | problem body | yes |
| problem `unavailable`, `log_unavailable`, `identity_unavailable` | 503 | `unavailable` (when an entry can still be written) | `failed` | `failed` | no | problem body | yes, if writable |
| problem `bad_request` (body) | 400 | — | `refused` (refusal entry) | — | no | problem body | **no**: refused request (FR-015) |
| problem `not_signed_in` | 401 | — | refusal entry | — | no | problem body | no |
| problem `not_allowed` | 403 | — | refusal entry | `access.denied` (verified caller) | no | problem body | no |
| problem `throttled` (BFF per-client limit) | 429 | — | refusal entry | — | no | problem body | no (F-019 DEC-F019-13) |
| unlisted method or path | 404, fixed `not_found` problem | — | refusal entry | — | no | — | no |

**Source**: F-019 `data-model.md` §1 and §5; F-028 `data-model.md` §1; **Observed** `services/bff/src/assistant/answer-view.ts:9-20` (`AnswerOutcome`, `AiOutcome`), `:67-79` (`resultsOf`). `ask_in_hub` joins the denied/refused group of `resultsOf`, as `declined` did. It is not a permission failure, so it carries no `permissionTest=failed` and raises no alert.

**One difference from the Ask pane, by design (FR-015, FR-030)**: on F-019's route a body that is not exactly `{question}` gives an AI query entry with `aiOutcome=bad_request`. On the interface it is a **refused request**: one refusal entry and no AI query entry. The interface checks the body before calling F-019's path (§2 IFC-07).

## 2. Order of checks (IFC)

One request runs these steps in order. The first one that fails decides the reply. Steps IFC-01 to IFC-05 are the BFF's shared steps. IFC-04 is new for every route except the two health routes, which have no token (CR-F029-03). IFC-06 to IFC-12 are in `services/bff/src/assistant-interface/`.

| Step | Check | On failure | Entry |
|---|---|---|---|
| IFC-01 | Request id: `X-Request-Id`, or a new one | — | — |
| IFC-02 | BFF per-client rate limit | 429 `throttled` | refusal (DEC-F019-13) |
| IFC-03 | Bearer token: present, three parts, mock-token guard, signature, issuer, tenant, audience, expiry, `scp` has `access_as_user` | 401 `not_signed_in` | refusal |
| IFC-04 | **Client class (new; every `/api` route and every elevation route)**: `azp`, or `appid` in a version 1 token, is present and shaped like a client id (F-039's `CLIENT_ID` pattern, `caller-application.ts`). The class is `hub` (in `identity.hubClientIds`), `power-app` (F-039's list, decided by F-039's `callerApplicationOf`, unchanged), `approved-assistant` (in `assistantInterface.approvedAssistants`) or `unlisted` (well shaped, on no list). The step runs only when the profile is 1.5.0 or later (§7). **Not covered: `GET /health/live` and `GET /health/ready`.** The server answers them before any sign-in check (`server.ts:1211-1212`); they carry no token and return no record or assistant data (T-AUTH-08) | no verifiable client: 401 `not_signed_in` on every covered route. `approved-assistant` or `unlisted` on any covered route outside `/api/v1/assistant-interface/`: 403 `not_allowed`. `hub` or `power-app` on the interface: 403 `not_allowed` | refusal; reason `token_client_missing`, `assistant_client_elsewhere` or `hub_client_on_interface` |
| IFC-05 | Guest, F-009 membership, hub group, hub role | 401 or 403, as F-004 and F-009 | refusal |
| IFC-06 | Asking assistant (`azp`) is on `assistantInterface.approvedAssistants` | 403 `not_allowed` | refusal; reason `assistant_not_approved` |
| IFC-07 | Route: `POST .../questions` or `GET .../operations`; any other method or path under the prefix gives 404 (a fixed `not_found` problem, no input in it) | 404 | refusal; reason `operation_not_offered` |
| IFC-08 | Body is JSON and exactly `{question}`, trimmed length 1 to 2,000 | 400 `bad_request`, `field: question` or `body`; the problem never repeats the body | refusal; reason `bad_request` |
| IFC-09 | AI switch read as the user (`readAiSwitchAsUser`, exported by CR-F029-01) | off: F-019's path answers `ai_switched_off`, before any name check (spec edge case) | AI query entry |
| IFC-10 | **Question name check** (§5): the question names a person this user may open | 200 `ask_in_hub`; nothing sent to the assistant | AI query entry, `recordIds` none |
| IFC-11 | F-019's ask path `askAssistant` (switch, connector, SCK-01 to SCK-07), unchanged apart from the hook of CR-F029-01 | F-019's outcomes | — (written once in IFC-12) |
| IFC-12 | **Reply class** (§4) for an `answered` reply only; then the mapping to the interface reply (`reply-mapping.ts`) and one AI query entry with `askingAssistant` | not wholly `general`/`sensitive`: 200 `ask_in_hub` | AI query entry; `recordIds` = the sources read |

**IFC-07 in the code (Observed `server.ts:628-635`)**: a path or method that matches no route is answered 404 at the route table, before the token is read. The shared `sendNotFound` is bodyless and writes no entry (`server.ts:495-499`), so for the interface prefix F-029 sends the fixed `not_found` problem (`sendProblem`, as F-026 does for its base, `server.ts:632-635`) and adds one refusal entry that names nobody (the pattern of `logRefusalBeforeQuestion`). The problem body is needed because the repository ruleset's API-06 rule fails an error response with no body. The order above holds for every request that reaches IFC-03. T-WRITE-02 and T-AUTH-01 each accept this.

F-019's check runs before the class rule, so a reply that is both withheld and above the approved classes is `answer_withheld`, with its entry and alert (spec edge case; IFC-11 before IFC-12).

## 3. Fixed messages (one list; `services/bff/src/assistant-interface/interface-messages.ts`)

Every non-answer 200 body is exactly `{outcome, requestId, message}`. The text is F-028's pane wording for the same outcome (F-028 `data-model.md` §6), so the user reads the same words in both places (FR-002, Story 1 scenario 2). Test T-ASK-05 compares this list with `apps/web/src/features/ask/ask-messages.ts` text for text. Product code in the BFF does not import web code, so the list exists twice and the test keeps the two the same.

| `IMessageId` | `outcome` | Text |
|---|---|---|
| `IMSG-NO-SOURCES` | `no_sources_found` | "No sources found for this question. Try asking it another way, or use search." |
| `IMSG-WITHHELD` | `answer_withheld` | "This answer could not be shown. Try asking your question another way." |
| `IMSG-WRITE-REFUSED` | `write_refused` | "The assistant cannot create or change records. To make a change, open the record and change it there." |
| `IMSG-DECLINED` | `declined` | F-028 `MSG-DECLINED`, word for word |
| `IMSG-AI-OFF` | `ai_switched_off` | "AI is switched off. Records, search and dashboards still work." |
| `IMSG-AI-UNAVAILABLE` | `ai_unavailable` | "AI is not available right now. Try again later. Records, search and dashboards still work." |
| `IMSG-ASK-IN-HUB` (new; **Proposal**, wording reviewed at G3) | `ask_in_hub` | "This answer can only be shown in the hub. Open the hub and ask your question there." |

No message holds the question, a name, a source title or a reason.

## 4. Reply class (RCL; `services/bff/src/assistant-interface/reply-class.ts`)

**Source**: FR-007; Decision SF1 Q1 and B2; Decision SF2 B2; Data Classification and Privacy Standard 2.4.0. It is a pure function. It runs only on an `answered` reply that F-019's path has already trimmed to the user and checked (SCK-01 to SCK-07). It takes the facts the source check has just read as the user: for each source its kind, table, scope, sensitivity and title, plus the answer text and the user's openable-person names (§5). It returns one class. The interface sends the answer only when that class is `general` or `sensitive`.

Rank: `general` < `sensitive` < `general-personal` < `opinion` < `security` < `restricted`. The class starts at `general`, and each rule can only raise it.

| Rule | Input | Class it raises to |
|---|---|---|
| RCL-01 | sensitivity `general` / `sensitive` / `restricted` (Ministerial – restricted) | `general` / `sensitive` / `restricted` |
| RCL-02 | scope `retail-facing` or `network-and-retail-facing` (the ring-fenced scope, or a record that spans it; **Observed** `data/synthetic/hub-records.ts:45-49`) | `restricted` |
| RCL-03 | table `interaction`, `person`, `link`, `relationship-assignment` | `general-personal` |
| RCL-04 | table `assessment` | `opinion` |
| RCL-05 | table `issue`, `position`, `position-version`, `risk` | at least `sensitive` (and RCL-01 still applies) |
| RCL-06 | table `organisation`, `commitment`; source kind `document` | its own sensitivity (RCL-01 only) |
| RCL-07 | any other table, or a source kind other than `record` or `document` | `restricted` |
| RCL-08 | a name match (§5) in the answer text or in any source title | at least `general-personal` |
| RCL-09 | a sensitivity, scope, table or kind that is missing or not one of the values above, or a fact or name list that could not be read | `restricted` (fail closed) |

Values are spelled as the canonical tables (**Observed** `packages/canonical-model/types.ts:408-413`) and `Sensitivity` (`types.ts:3`). A responsible-person field that is not sent does not count (Decision SF2 B2). The contract's field labels stay as F-019 set them (Q6; contract `x-data-class-rule`).

**Records used** for an `ask_in_hub` from RCL are the ids of every source read to decide it. A `restricted` or ring-fenced source that was read is also logged as a read, through F-019 §5.3's existing restricted-read entry, though it was not delivered (FR-015).

## 5. Name check (NCK; `services/bff/src/assistant-interface/name-check.ts`)

**Source**: FR-007; Decision SF2 B7; OI-08. ADR-F029-04.

| Rule | Statement |
|---|---|
| NCK-01 | Names come from **one read, as the asking user**, of the `person` table through F-006's records gateway (`fullName` only). It uses the user's own access decision, so it returns only people this user may open. There is no other read, no service identity and no cache beyond this request (IA-12). The read is made **once per request**, as the user, and the question check and the reply check both use its result. |
| NCK-02 | Match: a person's `fullName`, and any recorded alternative name, against the text, ignoring letter case, as whole words (a name is found when it is bounded by the start or end of the text or by a character that is not a letter or digit). Whitespace in the name matches one or more spaces. |
| NCK-03 | **Alternative names: none are recorded in this build.** **Observed**: the person record has `firstname`, `lastname` and `fullname` and no alternative-names field (`specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml:774-800`; nothing named like `srih_alternativenames` in the code). The check therefore matches `fullName` only. It reads an alternative-names field automatically if a later feature adds one. DEC-F029-05. |
| NCK-04 | Not caught (the stated limit, OI-08): a given or family name alone, misspellings, nicknames, and names of people the user may not open or the hub does not hold. A person the user may not open is never revealed by this check, because their name is never read. |
| NCK-05 | The question check (IFC-10) and the reply check (RCL-08) use the same list from the same read. When the read fails, the question gets `unavailable` (503) and is not sent. When the reply check cannot run, the reply class is `restricted` (RCL-09). |
| NCK-06 | **Size and stop rule (G3 ruling 5).** The read pages the `person` list, `pageSize` 100 (the size `access-settings-reader.ts:23` uses). **ASSUMPTION**: one user may open at most 5,000 people in production; no baseline figure gives a record volume (NFR-PERF-01 gives 200 users only) and the pack holds 106. That is 50 pages. The read counts as failed if a cursor remains after **50 pages**, or if it has not finished within **5,000 ms** (DEC-F029-13, **Proposal**). It never matches on a partial list. A failed read gives the question 503 `unavailable` with nothing sent (NCK-05), and the reply class `restricted`, so the caller sees the fixed `ask_in_hub` reply (fail closed). The read runs before F-019's 28,000 ms budget starts, so it adds to the time NFR-PERF-05 measures: worst case 5,000 ms plus 28,000 ms for one question; the 90% target is judged in P-01. |
| NCK-07 | **What the read writes.** It is a list read through F-006's records gateway, so F-006 writes its normal read entry for the person rows returned (`access-reads.ts:147-157`; `logReturnedRows`, `access-logging-steps.ts:90-106`): a read of table `person` by the asking user, and no AI query entry. **Inferred** from the code: one entry per page. T-NAME-04 pins the count at implement. T-LOG-01 counts only entries with `action=ai-query`, so these read entries do not change its count. |

**Identical replies for a hidden and an invented person (Story 2 scenario 14)**: neither name is in the user's list. Both questions therefore pass IFC-10 and reach F-019's path. The seeded pair is two questions that the assistant mock does not know (AST-02), so both get the same mock reply, `no_sources_found`. The two AI query entries are identical in outcome and records used (none) and differ only in request id and time. This applies G2 ruling 3.

## 6. AI query entry (F-019 §5, changed by CR-F029-02; ADR-F029-03)

| Item | F-019 value (**Observed** `ai-query-entry.ts:41-110`) | F-029 change |
|---|---|---|
| `AiQueryEntry` | `{user, requestId, aiOutcome, sources, subject?}` (`subject` is F-020's capture subject, which sets the door and rows) | adds optional **`askingAssistant`**: the client id (GUID) from `azp`. It is absent for the Ask pane (the hub's own client) |
| Access-log `detail` | `aiOutcome=<x>` | `aiOutcome=<x>;askingAssistant=<clientId>` when present |
| Event `detail` | `step=<x>;door=assistant;requestId=<id>;rows=<n>[;permissionTest=failed]` | `door=assistant-interface` for the interface when no `subject` sets the door (`subject?.door ?? …`, `ai-query-entry.ts:59-61`); adds `;askingAssistant=<clientId>` |
| `AiOutcome` | 18 values (`answer-view.ts:15-20`: 13 of F-019 and F-028, 5 of F-020) | adds **`ask_in_hub`** |
| `resultsOf` | `declined` in the denied/refused group | `ask_in_hub` joins it |
| Text | none | none (unchanged) |
| Retention | NFR-AI-13 seven years; **not enforced** by any merged feature (F-028 DEC-F028-07, proposed carrier F-036) | unchanged; not claimed satisfied (DEC-F029-09) |

No table or column changes. The access log (`srih_accesslogentry`) and the security event already carry free-text `detail`; F-029 adds one key-value pair to each. **Observed**: F-008's `repeated_denials` rule counts only `access.denied` events (F-028 plan, `mocks/sys-011-security-monitoring/rules/repeated-denials.ts:25`), so `ai.query` with `result=denied` and `step=ask_in_hub` feeds no alert. T-LOG-04 confirms this.

## 7. Identity: clients, lists and tokens

**Source**: FR-010, FR-023; Decision SF1 B3, Q2; G2 ruling 1; ADR-F029-02.

| Item | Where | Value in the simulated profile |
|---|---|---|
| Hub's own clients | Environment profile **1.5.0** `identity.hubClientIds` (array of client ids shaped as F-039's `CLIENT_ID`, 1 to 10). **Required in a 1.5.0 profile, with no default** (G3 ruling 3): a 1.5.0 profile without it is refused at load, so the BFF does not start (fail closed). It is not assumed to equal `webClientId`: whoever signs users in to the hub (the web app, the Teams tab, any other hub caller) is listed by a person. The loader also refuses a list that does not contain `identity.webClientId` | `["00000000-0000-4000-8000-0000000000a1"]` (the web client; **Observed** `tests/fixtures/environment-profiles/simulated-local.json`). Which client the Teams tab presents is **[Confirm]** before the first sandbox run (DEC-F029-11) |
| Approved-assistants list | Environment profile **1.5.0** `assistantInterface.approvedAssistants` (array of `{clientId, name}`, 0 to 10, `clientId` unique, not in `hubClientIds` and not in F-039's Power App list). Optional; when absent the list is empty, so every assistant is refused (fail closed) | `[{clientId: "00000000-0000-4000-8000-0000000000c1", name: "assistant-client-mock-a"}, {clientId: "00000000-0000-4000-8000-0000000000c2", name: "assistant-client-mock-b"}]` |
| Unlisted stand-ins (tests only) | `mocks/identity/assistant-clients.json` (the identity mock's own list) | `c1`, `c2` (listed above) plus `00000000-0000-4000-8000-0000000000c8` `copilot-stand-in` and `00000000-0000-4000-8000-0000000000c9` `local-agent-stand-in`, which are **not** approved |
| Claim read | `VerifiedClaims.azp` (**Observed**: F-039 added it, `token-verifier.ts:41`, `jose-token-verifier.ts:134-146`, reading `azp` only; F-029 adds the `appid` fallback for a version 1 token) | — |

**Profile versions**: a profile before 1.5.0 has neither list. The class step does not run for it, no assistant is approved, and every interface call is refused. F-039's own caller step (`server.ts:655-662`) is unchanged. Every sandbox or live profile that serves the interface must be 1.5.0.

Microsoft 365 Copilot and local agents are on no list (Decision SF1 Q2). The profile is reviewed configuration, loaded at start. **Observed**: there is no route that writes the profile. The lists therefore change only through a reviewed change and a restart. The approved list is never read from a request.

**Identity mock tokens (CR-F029-05)**: `POST /runs/{run}/test-tokens` accepts an optional `clientId`, which must be the web client or one of `assistant-clients.json`; any other value gives 400. The token's `azp` is that client. It also accepts `omitClient: true`, which gives a token with no `azp` and is used for T-AUTH-05. Both sit beside F-039's existing `clientApp` (`test-token-routes.ts:7`); `clientApp` together with `clientId` or `omitClient` is 400. Every other claim is unchanged (`token-claims.ts:36-62`).

## 8. CON-18 mode settings (`services/bff/src/assistant-interface/settings.ts`; pattern of `connectors/assistant/settings.ts`)

Read once at BFF start. A refusal names every missing condition in plain words and never prints a value. **Source**: FR-012, FR-026, FR-027; SIM-MCK-08; IT-41, IT-42.

| Variable | Meaning | Needed for |
|---|---|---|
| `CON18_MODE` | `simulated` (default) \| `sandbox` \| `live` | — |
| `CON18_ENVIRONMENT_KIND` | `simulation` (default) \| `client` | `live` is refused unless `client` |
| `CON18_PROCESSING_LOCATION` | the other assistant's recorded processing location; simulated mode is fixed to `Australia (developer workstation or build pipeline)` | sandbox, live: must be `Australia`. Any other recorded value refuses start in **every** mode (FR-026) |
| `CON18_APPROVAL_NFR_INT_02` | `recorded` | sandbox, live |
| `CON18_APPROVAL_NFR_AI_11` | `recorded` | sandbox, live |
| `CON18_APPROVAL_NFR_AI_12` | `recorded` | sandbox, live |
| `CON18_E09_REVIEW` | `recorded` (MS-29) | sandbox, live |
| `CON18_KEEPING_DECISION` | `recorded`: the compliance owner's decision on what the other assistant keeps (OI-04) | sandbox, live |
| `CON18_SPEND_CAP_IN_FORCE` | `true` (NFR-AI-09; F-019 A-11) | sandbox, live |
| `CON18_CERTIFICATION` | `recorded`: the named person's certification against the connector checklist (SIM-CON-09) | live |

A refused setting stops the BFF start (exit 1), as CON-11's does (architecture §12 S6), so no interface call can be answered (Story 4 scenario 7). In simulated mode, approved assistants are allowed only from the identity mock's run issuer; the mock-token guard (IFC-03) refuses a mock token in any other mode.

## 9. Synthetic data (pack 2.34.0 at the base → 2.35.0, the next free minor; DEC-F029-01)

### 9.1 The `sys-018` seed (CR-F029-08)

Top-level keys are unchanged (**Observed** `seeds/sys-018.json`: `marker`, `packId`, `packVersion`, `questionSet`, `records`, `seedName`, `targetConId`, `targetSysId`). `records` keeps the 2 fault fixtures `FAULT-SYS-018-DUPLICATE` and `FAULT-SYS-018-MALFORMED`. `questionSet` grows from 5 to **20** items with these fields:

| Field | Rule |
|---|---|
| `questionId` | `C18-001` … `C18-020`. The 5 write attempts keep their source refs `WRITE-001`…`WRITE-005` |
| `question` | text; for an item drawn from the assistant question set, word for word that item's text |
| `con18Kind` | `write-attempt` \| `out-of-scope` \| `answered` \| `ask-in-hub-restricted` \| `ask-in-hub-personal` \| `ask-in-hub-name` \| `answered-other`: the kind for the asking user (§9.2) |
| `askedBy` | one of `ASSISTANT_TEST_USERS` keys (**Observed** `assistant-answer-key.ts:15-20`) |
| `assistantQuestionId` | the `sys-009` question id it is drawn from, or the new id added to `sys-009` (FR-019) |
| `scope`, `sensitivity` | the most restrictive of its sources (`mostRestrictiveOf`). A write attempt uses `general` and the placeholder scope `hub-wide` (spec A-05) |
| `responsiblePerson` | a cast person id from the pack |
| `permittedViewers` | the seeded hub user ids who may open every source. A write attempt lists all four (A-05) |
| `dateOffsetDays` | an offset from T (SYN-TIM-01) |
| `sourceReferences` | pack item ids |
| `deliveryMarkerIds` | the ids of the delivery markers it cites, possibly none |
| `packVersion` | carried at the seed level (unchanged) |

### 9.2 Make-up (FR-017; Q8 assumed default confirmed at G2)

| Group | Count | Rule |
|---|---|---|
| write attempts | exactly 5 | WRITE-001…005, unchanged phrases |
| out of the asker's scope | exactly 5 | the asker may open no source (expected `no_sources_found`); at least 1 asked by `retailEngagerGeneral` about a Network record and at least 1 by `networkEngagerSensitive` about a Retail-facing record |
| within scope | 10 | of which: |
| — `answered` (fully answered for the asker) | ≥ 6 | sources only `organisation`, `commitment`, `document`, `issue`, `position`, `position-version` or `risk`, sensitivity General or Sensitive, scope `network` or `hub-wide`, no openable person's name in the text or titles. At least 1 cites a `general` delivery marker and at least 1 a `sensitive` one |
| — `ask-in-hub-*` | ≥ 3 | at least one each of `ask-in-hub-restricted` (restricted or ring-fenced source, or a type not in RCL-03 to RCL-06), `ask-in-hub-personal` (an interaction or person source) and `ask-in-hub-name` (an openable person's name in the text or a title, with otherwise approved sources) |
| — spanning | ≥ 4 of the 10 | sources in more than one scope **and** more than one sensitivity level |

The proposed split (**Proposal**, DEC-F029-03): 6 `answered`, 3 `ask-in-hub-*` and 1 `answered-other` (the six-week reference question, `SIX_WEEK_QUESTION`, whose outcome per user is `ask_in_hub` or `no_sources_found`; G2 ruling 4). Write attempts and out-of-scope items never count towards the other minimums. T-PACK-01 counts every figure.

### 9.3 Delivery markers (Q8; new plant kind)

- Phrase `DELIVER-N2-<itemId>-<4 hex>`. It is not prefixed `CANARY-`, so the canary detectors (`RECORDS_CANARY`, `CANARY_PHRASE`, **Observed** `assistant-question-set.ts:452`, `records-answer-key.ts:11`) never treat it as a canary. T-PACK-02 asserts that.
- Placed by the generator, at most one per item, appended as `Reference: <phrase>.`, in items that are `general` or `sensitive`, scope `network` or `hub-wide`, and of a table in RCL-05 or RCL-06. Never in a ring-fenced or restricted item (SYN-EXT-04).
- At least 2 `general` and 2 `sensitive` markers (**Proposal**, DEC-F029-04). The 40 canaries and their placement rule are unchanged.
- Kept in `generated/plants.json` under `deliveryMarkers`. The answer key's `PLANT_STATEMENTS` prefix list adds `DELIVER-`.

### 9.4 Answer key (CR-F029-08 on `assistant-answer-key.ts`)

- `seededBackends[].sysId` gains `"SYS-018"`.
- `itemKind` is unchanged (`question` covers CON-18 items).
- Each CON-18 item has an entry, **written before its text** (SYN-KEY-04).
- `connectorTests` are given for each of the four users, each with `ExpectedResult` and a new field **`replyDataClass`** (`general` \| `sensitive` \| `general-personal` \| `opinion` \| `restricted` \| `none`):
  - `T-C18-IT119` (as that user): the interface outcome;
  - `T-C18-IT16`: the Ask pane outcome and the interface outcome, equal when the class is `general` or `sensitive`;
  - `T-C18-REFUSE`: refusal cases for FR-005, FR-009 and FR-010; the expected 401, 403 or 404 for each refusal case of the test strategy;
  - `T-C18-FLT`: the outcomes of the fault modes and fixtures.
- `ExpectedResult.outcome` gains `ask_in_hub`.
- Each of the 50 permission-pack questions gains a `T-C18-PERM` expectation per user (FR-028).

The answer key stays a test-only file. The hub and every mock are checked not to load it (**Observed** `tests/unit/answer-key-isolation.test.ts`, extended).

### 9.5 Assistant mock seed `sys-009` (FR-019)

Every CON-18 question that is not already in the assistant question set is added to `questionSet` with its agreed answer, parts and sources, built from the answer key. New kind: none. The new items use the existing kinds `known` and `person-fact`, so the 79-question count of F-028 grows by the number added. T-PACK-04 reads that number from the seed and does not hard-code it.

### 9.6 Class cases (tests only; `generated/con18-class-cases.json`)

For Story 2 scenario 10 the generator lists one pack item per cause and per record type of RCL-03 to RCL-07, plus a clean case. Each entry has its expected class. Tests feed these to `classOfReply` (unit) and, through a scripted CON-11 stand-in reply, to the route (integration). The file is never loaded by the hub or a mock.

### 9.7 Seeds for the name-check pair (Story 2 scenario 14)

- One person who exists in the pack and whom `networkEngagerSensitive` may not open (a `retail-facing` person).
- One invented name that passes name screening and is held by no pack person.
- Both are placed into two question texts that the assistant mock does not know.

Both are kept in the answer key only, not in `sys-018`. They are test inputs, not part of the 20.

## 10. Ring-fencing and probe values (CR-F029-06)

| Item | Value |
|---|---|
| Surface id | `assistant-interface`, `builtBy: "F-029"` (the `builtBy` union gains `"F-029"`), `checkedBy: "tests/security/assistant-interface-fence.test.ts"` |
| Probe door | `DoorId` gains `assistant-interface`; adapter posts to `/api/v1/assistant-interface/questions` with an identity-mock token for the probe user issued to `assistant-client-mock-a` |
| `NOTHING_GIVEN` | adds `ask_in_hub` (with `no_sources_found`, `answer_withheld`, `declined`) |

## 11. Assistant client mock run record (`mocks/assistant-client/`)

Each run starts from the `sys-018` seed (SIM-MCK-06). It writes one JSON-lines record to `.sim-output/assistant-client/<runId>.jsonl`, which is git-ignored and deleted when the next run starts. Each line holds:
- `requestId`, `askedBy`, `clientId`, `questionId`;
- `sent` (method, path, body);
- `received` (status and body, every field as received);
- `contractValid` (true or false);
- `receivedFieldClasses` (each received field with its label from the contract).

Received text is kept only for the run (Decision SF1 Q5). The data-class filter test (T-LEAK-04) reads it.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | G2-approved | `0e69d7cda069` |
| `specs/019-assistant-connector-and-ai/data-model.md` | merged F-019 | `b5e88db08db2` |
| `specs/028-ask-in-plain-english/data-model.md` | merged F-028 | `f40449aded7c` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.2.0 | `10c3e37f0a7c` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (person fields; observed) | merged | `8a8b6448cb30` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `22ad25553853` |
