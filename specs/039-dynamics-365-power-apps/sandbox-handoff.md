# F-039 sandbox hand-off (T053)

**Ready for review.** Written by the implementing agent at T053, 2026-12-18. The agent does not run sandbox mode and has set no connector to sandbox or live. A person runs everything below, in the UST tenant or a vendor test system, after the gates named in each section. **Nothing here is evidence of access control:** a simulated result is early warning, and the hub's access rules are proved against real services (NFR-INT-11, SIM-MCK-09).

Sources: `test-strategy.md` rows T-SBX-01 to T-SBX-03, `connector-specifications/CON-19.md`, `CON-21.md`, `CON-20.md`, `research.md` (DEC-F039-12, DEC-F039-14), `quickstart.md`.

## Before any of the three

| Step | Who | Why |
|---|---|---|
| Record SYS-015, SYS-019 and SYS-024's data classes and Australian processing location in `governance/semantics/integration-catalogue.yaml` (OI-01). Until then every connector refuses every call, in every mode | Catalogue owner | **Source:** FR-013, ADR-F039-04. The agent never edits the catalogue |
| Check the facts marked [Confirm] in the three connector specifications (DEC-F039-12) | Architect, with the site or environment owner | The simulation cannot prove them (CON-19 §10, CON-21 §10, CON-20 §10) |
| Price LIC-013 and decide whether UST holds a Dynamics 365 licence (SIM Q12) | Product owner | Decides whether T-SBX-01 can run in Evo-Sim |
| Rebuild the pack and re-run T-CAT-02, T-IT69, T-IT116 and T-IT117 | Developer | They then assert that data flows, not that it is refused |

## Known gap: no sandbox start-up wiring

**Observed in the code:** the started system builds CON-19, CON-20 and CON-21 only when the environment profile's mode is `simulated` (`createSimulatedDynamicsServices`, `createSimulatedPortalServices` and `createSimulatedAppActionServices` return nothing otherwise), and it refuses any `CONnn_MODE` that is not `simulated` (`LIVE_MODE_REFUSAL`). So the settings below are what each connector reads, but starting the hub in sandbox mode with them needs wiring that this build does not have: the factories `createDynamicsConnector`, `createPowerPagesConnector` and `createPowerAppsDoor` accept `sandbox`, and nothing yet calls them with it. That wiring, and the on-behalf-of exchange, are a change a person decides on with the sandbox profile (the same shape F-041 used for CON-23's sandbox).

## T-SBX-01: CON-19 against Dynamics 365 (Evo-Sim)

- **Proves:** the connector's calls (`$select`, paging, the request identifier header) are accepted by the real Web API, and the five fault modes behave as simulated (T-CTR-01, T-FLT-01 to 05), with the user's own token.
- **A person sets:** `CON19_MODE=sandbox`; `CON19_BASE_URL` to the Evo-Sim environment; the nine `CON19_*` limits (they have no default outside simulated mode, so a missing one keeps the connector off); the on-behalf-of exchange that turns the hub user's token into a Dynamics 365 token (open item OI-F017-03: the simulated start uses a token the identity mock signs for the Dynamics audience instead).
- **If UST holds no licence:** record "no sandbox" here and prove CON-19 in the client's Test environment instead (FR-035, SIM-SBX-03).
- **Does not prove:** that Dynamics 365's own roles, business units and teams give each user what the seed's `permittedViewers` say; real throttling values; field-level security.

## T-SBX-02: CON-21 against a Power Pages site (Evo-Sim)

- **Proves:** the application-user token is accepted, the submission table is read with GET only, the same submission is handed on once across a part failure and a repeat run (T-CTR-02, T-FLT-06 to 10), and nothing is written or sent to a submitter.
- **A person sets:** `CON21_MODE=sandbox`; `CON21_BASE_URL`; `CON21_SUBMISSION_ENTITY_SET` (the real table's name, [Confirm] with the site owner); `CON21_TOKEN_URL`, `CON21_CLIENT_ID`, `CON21_AUDIENCE`; the client credential stored in the secret store under `CON21_CREDENTIAL_NAME` (default `con-21-client-credential`), never in a setting; the application user and its read-only custom role on the one table (ADR-F039-02); then the job is started by a person (it has no schedule).
- **Gates:** OI-01 recorded; the application user exists.
- **Does not prove:** that the custom role grants exactly Read on one table; a site whose table holds attachments. The handed-on store is in memory in this build (DEC-F039-07): a restart forgets it, so a hosted store is decided before any hosted run.

## T-SBX-03: CON-20 with a real Power App custom connector (Evo-Sim)

- **Proves:** a real custom connector's token carries the `azp` the caller rule expects, the four app actions answer as in T-IT116, and the request identifier reaches the BFF log (T-SBX-03).
- **A person sets:** `CON20_MODE=sandbox`; `CON20_POWER_APP_CLIENT_IDS` to the Evo-Sim Power App's client id (comma-separated; an empty or mistyped value means no Power App is accepted, which is the safe state); the app registration's `access_as_user` scope for the hub's API; the BFF's per-user limit (DEC-F039-14), because Power Platform calls come from shared Microsoft addresses and the simulated limit counts per client address.
- **Does not prove:** the custom connector's real token flow and its `azp` value until this test runs; data loss prevention policy effects (MS-04); what the app does with what it receives.

## What a person records afterwards

For each test: the date, who ran it, the setting values (names only, never a secret), the result, and what differed from the simulation. A difference is a change request to the connector specification, not a quiet edit.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/test-strategy.md` | at G4 | not computed here |
| `specs/039-dynamics-365-power-apps/connector-specifications/CON-19.md`, `CON-20.md`, `CON-21.md` | as updated at T052 | not computed here |
| `specs/039-dynamics-365-power-apps/research.md` | at G4 | not computed here |
