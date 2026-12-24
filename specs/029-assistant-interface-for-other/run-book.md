# Run book: Assistant interface for other assistants (F-029)

**Ready for review** (T036; read at G5). Simulated mode only: nothing here runs against a tenant. Sandbox and live are refused until a person records the conditions in `sandbox-handoff.md`. **Source**: FR-012, FR-015, FR-026, FR-027, `plan.md` (Rollback; Failure and degraded behaviour), `data-model.md` §1 to §3 and §6, E12-29-05.

## Start in simulated mode

1. `npm ci`, then `npm run generate` (pack 2.38.0 and its seeds).
2. `npm run start:local`. Every part, `assistant-client` included, is ready within 300 s. The default `CON18_MODE` is `simulated`; nothing needs setting.
3. The environment profile must be 1.5.0 (`identity.hubClientIds` and `assistantInterface.approvedAssistants`; the simulated fixture is `simulated-local.json`). A 1.4.0 profile gives an empty approved list and every interface call is refused 403.
4. **Known block on this branch:** the pack makes the system stop at start with `The seed GEN-038 has no review record yet`. A person writes `governance/approvals/004-sign-in-with-entra/directory-review-GEN-038.yaml` first. This is not a fault of the interface.

## The `CON18_*` settings and the refused start

| Setting | Value | Needed for |
|---|---|---|
| `CON18_MODE` | `simulated` (default), `sandbox`, `live` | all |
| `CON18_ENVIRONMENT_KIND` | `simulation` (default) or `client` | live needs `client` |
| `CON18_PROCESSING_LOCATION` | `Australia` | any other value refuses the start in every mode |
| `CON18_APPROVAL_NFR_INT_02`, `CON18_APPROVAL_NFR_AI_11`, `CON18_APPROVAL_NFR_AI_12`, `CON18_E09_REVIEW`, `CON18_KEEPING_DECISION` | `recorded` | sandbox, live |
| `CON18_SPEND_CAP_IN_FORCE` | `true` | sandbox, live |
| `CON18_CERTIFICATION` | `recorded` | live |

A refused start throws at `startBackend`, so the start script exits with code 1 as it does for CON-11 (**Inferred**: the exit code itself was `not run`, because it needs the started system) and prints one message that names every missing condition and never prints a value, for example `Sandbox mode is refused: CON18_PROCESSING_LOCATION must be Australia (...); CON18_APPROVAL_NFR_INT_02 must be recorded (...)`. Live is also refused in any simulation environment and, in this build, by F-002's own guard. Fix the named setting; do not work round it.

## Run the client mock and the probe

- `npm run assistant-client -- --run <name>` asks the 20 questions as each seeded user and the two fault fixtures. The run record is `.sim-output/assistant-client/<name>.jsonl`. It never holds a token.
- `npm run assistant-client -- --describe` prints its version, the interface version and what it leaves out.
- `npm run probe -- --assistant-interface-door <plan>` asks the ring-fence door as the Retail-side user. The expected result is `assistantInterfaceDoor=pass`: nothing is given.

## Read the refusals and the entries

- **Auth log** (one line per refusal, no name and no question text): the `reason` tells the cause. For this feature: `token_client_missing` (no client id in the token), `assistant_client_elsewhere` (an assistant's token on a route that is not the interface), `hub_client_on_interface` (a hub client on the interface), `assistant_not_approved` (client not on `approvedAssistants`), `operation_not_offered` (a path or method the interface does not offer), `bad_request` (body not exactly `{question}`), `mock_token_refused` (a mock token outside simulated mode), and `throttled` (per-address limit).
- **AI query entries** in the access log: `detail` is `aiOutcome=<x>;askingAssistant=<clientId>`. `askingAssistant` is absent for the Ask pane. A compliance reviewer filters on it to see which assistant asked. Entries never hold the question or the reply text; the sources are listed as record ids.
- A refused request writes one refusal entry and no AI query entry. A question written by the interface writes one AI query entry, plus the read entries the name check causes (up to 50 for each question; see `cost-model.md`).

## How to tell CON-18 is down

CON-18 is the inbound interface, so "down" shows as what the other assistant sees and what the hub counts:

- `ai_unavailable` outcomes in AI query entries (the assistant connector is down, its breaker is open, or it answers 401 or 403);
- 503 responses from `POST /api/v1/assistant-interface/questions` (`unavailable`: records store, name list, access log or outbox down; `identity_unavailable`);
- refusal counts rising in the auth log, in particular `assistant_not_approved` or `throttled` for one client;
- 504 `timeout` or 502 `bad_data` from the assistant.

**The hub keeps working** without CON-18: every screen, the Ask pane and every other connector are unaffected. The interface has no queue and no stored reply. **Nothing is replayed** when it returns: a question that failed is not kept and is not asked again by the hub; the other assistant must ask again (E12-29-05). A repeated question is decided afresh against the current settings.

## Rollback

Revert the feature's merge commit. This removes the interface module, the client-class step, profile 1.5.0 support, the `askingAssistant` field and `ask_in_hub` value, the identity-mock options, the client mock, the probe door and surface, and the generator extension, all together. It restores the pack of the base (2.34.0 at the time of writing); run `npm run generate` to confirm. A 1.5.0 profile then fails to load, so the simulated profile fixture reverts with the commit. No tenant, store, cloud resource or schema migration is involved. Entries with `askingAssistant` written in a simulated run disappear with the run.

**Partial rollback caution:** keeping the client-class step and removing the interface is possible but **not tested**. It would refuse every assistant token with nowhere to use it, which is safe. **Inferred**: removing the class step and keeping the interface would not be safe, because the class step is what keeps assistant tokens off every other route; do not do it.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/029-assistant-interface-for-other/plan.md` | approved at G3 | — |
| `specs/029-assistant-interface-for-other/data-model.md` | approved at G3 | — |
