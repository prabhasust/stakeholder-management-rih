# Mock specification update (D15 delta): assistant mock (SYS-009), capture proposals (F-020)

**Ready for review (G3).** This file changes F-019's `specs/019-assistant-connector-and-ai/mock-specification.md` through CR-F020-02. A part not named here is unchanged. Sources: spec FR-027, FR-029, FR-035; SIM §5.16 Assistant row ("It calls no AI model"), SIM-MCK-05, SIM-MCK-10, SIM-MCK-14; `contracts/ai-capture-seed.schema.json`; `data-model.md` §10.4. The mock is test-only, never deployed, and holds synthetic data only.

## 1. Identity

| Field | Value |
|---|---|
| Mock | `mocks/assistant/` (unchanged folder) |
| Stands in for | SYS-009 |
| Serves connector | CON-11 (`askQuestion` and the new `proposeCaptureFields`) |
| Version | **1.1.0 → 1.2.0** (`description.ts` `MOCK_VERSION`) |
| Copies | `assistant-copilot-studio.openapi.yaml` with the capture event values of `assistant-capture-proposal.schema.json` |
| Hosting | unchanged: HTTPS `127.0.0.1:3447`, part `assistant-mock`, started by `npm run start:local` |

## 2. Operations offered

No new route. The conversation routes of F-019 also accept one event activity named `srih.captureProposalRequest`. The mock answers it as a server-sent stream ending in `event: end`.

## 3. State and seed

| What it holds | Seeded from | Reset returns it to |
|---|---|---|
| `captureProposals[]` in `data/synthetic/seeds/sys-009.json` (schema `contracts/ai-capture-seed.schema.json`): `caseId`, `sourceFingerprint`, `sourceKind`, `reply`, `scriptedDifference`, `extraActivities` | built by script from `ai-capture-answer-key.json` at pack 2.17.0 (FR-035); never by hand | the seed, with an empty request log |

The seed carries the pack version. A seed of another version is refused at start (AST-10).

## 4. Rules (AST-13, new)

- **AST-13a Fingerprint.** For a received `srih.captureProposalRequest`, the mock computes `sourceFingerprint` as the SHA-256 (lower-case hex) of `sourceKind + "\n" + subject + "\n" + address + "\n" + time`. The address is `from.address` for an email and `organiser.address` for a meeting. The time is `sentAt` for an email and `startsAt` for a meeting, exactly as received. The hub sends no extra key.
- **AST-13b Answer.** If an entry matches, the mock sends its `reply` as one event activity `srih.captureProposal`. If none matches, it sends a stream with no such event; the connector reads this as `no_proposal`.
- **AST-13c Requested fields.** Every property of `reply` whose field is not in `requestedFields` is left out. So the hub never receives an Off field's value, or sentiment it did not ask for (FR-025, FR-022).
- **AST-13d Traps.** Entries with `extraActivities` add content the hub must drop (FR-029):
  - `action-activity`: a suggested action;
  - `write-refused-event`: a `srih.writeRefused` event;
  - `extra-property`: an undeclared property inside the value;
  - `link-message`: a message activity with a link.
- **AST-13e Hard cases.** The scripted reply differs from the truth as `scriptedDifference` says: `wrong-role`, `missed-soft-commitment`, `sentiment-flipped`, `unsupported-values` or `out-of-rule-values` (P-06).
- **Token and run credential.** As AST-01 and AST-11: an expired mock JWT gets 401; one without the agent-invoke permission gets 403.
- **No model.** The mock calls no AI model and no outside address.

## 5. Fault modes (F-002; switched by `PUT /v1/mock-runs/{runId}/fault`)

The same five modes apply to the capture request:

| Mode | Behaviour |
|---|---|
| `down` | 503 on every call (the connector retries once) |
| `slow` | 10,000 ms before the reply |
| `throttled` | 429 with `Retry-After` 30 s (a run setting may set 1 s) |
| `bad_data` | a stream that does not parse and has no end event |
| `duplicate` | every activity twice, including the `srih.captureProposal` event |

The mode is recorded in each log entry.

## 6. Field log and status view

- **Field log** (AST-07, SIM-MCK-10). Each capture request adds one entry: `requestIdentifier`, the received field names (for example `body`, `subject`, `from.address`, `requestedFields`), their classes from the contract map, `outcome` `proposeCaptureFields:<proposal|no_proposal|fault>`, `origin: hub`, `runId`. It never holds text. Tests read it through `fieldLog(runId)` to prove that no note text, attachment, hidden field or `opinion` field was received.
- **Status view.** It holds the time, user id, request id, `caseId` (or `unknown`) and outcome. It never holds source text, reply text or a name (P-01 of F-019).

## 7. What this mock leaves out

| Left out | Why it matters | Confirmed in sandbox by |
|---|---|---|
| Real proposal quality (people, roles, topics, sentiment, commitments) | the answers are scripted from the answer key | a person's scoring run (T-SBX-02) |
| Real resistance to instructions hidden in emails and meetings | the mock adds trap content but does not "obey" it | a person, on every trap item |
| Real event-activity triggering and event replies **[Confirm]** | ADR-F020-03 rests on it | a person, before the first sandbox run |
| Real offsets of `spans` into the plain text | highlights could point at the wrong text | a person |
| Real permission trimming, processing location, cross-region movement, usage metering | as F-019 | as F-019 |

## 8. Safety checks and tests

The F-019 safety checks are unchanged (synthetic only, mock tokens only, under `mocks/`, one start command, the "SIMULATED DATA" marker). Added tests:
- contract tests of every capture reply against the schema (T-CTR-01);
- each fault mode on the capture request (T-FLT-01 to T-FLT-05);
- the AST-13c requested-fields filter (T-OFF-03);
- the fingerprint matching every seeded case once (T-SEED-01);
- the field log holding no text (T-SEND-02).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D15-mock-service-specification.md` | 2.7.0 | `28d10839384b` |
| `specs/019-assistant-connector-and-ai/mock-specification.md` | F-019 | `c60695039326` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-seed.schema.json` | plan stage | `eb3b766b1707` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | `60691f9fe46f` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
