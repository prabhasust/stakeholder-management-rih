# Mock specification (D15) — assistant client mock (SIM 5.17), for CON-18

**Ready for review (G3).** The mock is a script that asks the hub's assistant interface as a named seeded user would. It extends the second assistant client of SIM 5.8. It stands in for Microsoft 365 Copilot or an approved local agent. It is a **caller**: it serves no interface and listens on no port, and the hub never reaches it (FR-011). Folder: `mocks/assistant-client/`. Version: **1.0.0**. It copies interface version **1.0.0** (`contracts/assistant-interface.openapi.yaml`).

## State per run

- Each run starts from the `sys-018` seed. It refuses a seed of another pack version through `assertSeedPackVersion` (SIM-MCK-15, SIM-MCK-16).
- It writes the run record `.sim-output/assistant-client/<runId>.jsonl` (`data-model.md` §11). The record is deleted when the next run starts, and received text is kept only for the run (Decision SF1 Q5).
- No other state.

## What it does

| Rule | Statement |
|---|---|
| ACM-01 | Gets each user's token from the identity mock (`POST /runs/{run}/test-tokens` with `clientId`) and holds only identity-mock tokens (SIM-MCK-04, SIM-M365-04). |
| ACM-02 | Asks each `sys-018` item as its `askedBy` user, with a new `X-Request-Id`. It can also ask any given question as any of the four users, and with a listed or unlisted client. Tests use those options. |
| ACM-03 | Validates every reply against the contract file and records `contractValid`. |
| ACM-04 | Records every field received, with its contract label. Never judges the class itself (FR-025: the test judges it). |
| ACM-05 | Sends the two fault fixtures: `FAULT-SYS-018-MALFORMED` (a body that is not exactly `{question}`) and `FAULT-SYS-018-DUPLICATE` (the same request twice). |
| ACM-06 | Calls nothing other than the BFF on loopback and the identity mock. Holds no real data and no credential that works on a real system. Is never deployed (SIM-MCK-18). Its folder is excluded from every build artefact (dependency rule `product-code-never-imports-mocks`). |

## Commands

- `npm run assistant-client -- --run <id> [--user <key>] [--describe]`.
- It is started as part `assistant-client` by `npm run start:local`, ready when the seed has loaded (SIM-MCK-14: within 300 s).

## What it leaves out (SIM-MCK-17, SIM-M365-05)

The real Microsoft 365 Copilot:
- signs the user in by its own method (OI-02);
- chooses when to call the hub from the user's prompt;
- rewrites, summarises or combines the reply with other sources;
- shows its own name, icon and tone, and the AI mark;
- may keep the conversation (OI-04);
- runs in Microsoft's regions (NFR-AI-01);
- has its own throttling and timeouts;
- may act on instructions in the reply text (E09-29-01, R-29-05).

The mock does none of these. It sends the question exactly and keeps the reply exactly.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/integration-simulation-spec.md` (§5.17, SIM-MCK-13 to 18, SIM-M365-04, 05) | v1.5 | `8c40d051c99b` |
| `specs/019-assistant-connector-and-ai/mock-specification.md` | merged F-019 | `c60695039326` |
