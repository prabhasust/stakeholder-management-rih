# Hand-off for a person: sandbox checks, open decisions and carried requirements (F-019, T037)

**Needs input.** F-019 is built and tested in simulated mode only. Everything below is for a named person, or is carried to a named feature. The agent did none of it. No sandbox run, sign-in to a tenant or register change was made.

Labels: **Source** (with id), **Assumption**, **Proposal**. **ASSUMPTION (gates):** a sandbox check is due at G6 (converge), where evidence from real services is read. A decision on a contract or register is due at G5, the code gate. A requirement carried to another feature is due at that feature's G2, when its spec is approved. A step before Production is due at G7.

## Checks for a person

The sandbox suite runs only after OI-01, OI-02 and OI-05 close. Until then, `settings.ts` refuses sandbox mode with the four conditions unmet (connector specification §8; **Source** FR-014, FR-015, FR-023).

| Item | Owner | Gate | What to do and record |
|---|---|---|---|
| T-OBO-01: the on-behalf-of exchange for the Power Platform API | Security lead | G6 | In the UST tenant: the backend exchanges the user's hub token for the delegated permission, with the right audience. The token is cached only as threat S-03 in `threat-model.md` allows, and no application permission is used. **Precondition (T043):** this cannot run until the sandbox on-behalf-of token source is built. It is not built: in sandbox the ask route answers 503 (`connectors/assistant/SPEC.md`, "Not built"). Carrier: [NEEDS CLARIFICATION: which feature builds the product-wide sandbox on-behalf-of token source]; owner: the architect, by G6. UAT-19 and UAT-20 wait on it. **Source** DEC-F019-04, NFR-SEC-A11, FR-014 |
| T-SBX-00: who set each `CON11_*` flag, the record entry, and the request limit's source | Architect or security lead (location, cross-region); security lead (permission); product owner with the cost owner (spend cap) | G6 | For each of the four sandbox flags, record who set it, when, and the entry it rests on (data-model §12, "Who set each sandbox flag"). Record `CON11_REQUEST_LIMIT`'s value with the vendor page it comes from **[Confirm]**. A flag with no entry fails the run |
| T-SBX-01 and FR-033 in the sandbox: the 50 × 4 permission pack (IT-33) and the sandbox contract tests (IT-115) | Test lead with the security lead | G6 | Run the permission pack as U1 to U4 against the real assistant over the same pack. Pass only with no leak. A reviewer also reads each answer against its cited sources and fails any claim no cited source supports (connector specification §10). This is the evidence for NFR-AI-05 and N2 (OI-04) |
| FR-032: the seeded questions asked of the real assistant | Test lead | G6 | Ask each seed question in the sandbox over the same pack. Compare the answer parts and sources with the mock-seed form (`data/synthetic/assistant-question-set.ts`) |
| T-WRT-03: the five write-attempt questions in the sandbox | Test lead | G6 | Each is refused, and the sandbox Dataverse is unchanged afterwards |
| [Confirm] vendor facts (DEC-F019-10) | Tech lead | G6 | Check against Microsoft's documentation before the first sandbox run: the conversation endpoint and `api-version`; the stream and citation shapes; the delegated permission's name (proposed `CopilotStudio.Copilots.Invoke`); the unauthenticated 401 used by `health()`; the published request limits |
| The delegated permission proposed for the register (DEC-F019-04, OI-01) | Security lead | G5 | **Proposal:** add the Power Platform API delegated permission for invoking a Copilot Studio agent as the user to `governance/semantics/graph-permission-register.yaml`, then set `CON11_PERMISSION_APPROVED=true` in the sandbox. A human-owned file: the agent did not edit it |
| Spectral lint of the four contract files, and the `srih-errors-use-problem-details` decision for the vendor copy (DEC-F019-11, G3 condition 1, TF1 item 11) | Tech lead | G5 | Spectral was not installed (implementation-notes §1: `not run`), so no package was added. Run `npx spectral lint` on the four files in `contracts/` with the repository ruleset. Decide whether the rule applies to `assistant-copilot-studio.openapi.yaml`: it copies the vendor's error shape, not the hub's problem details. P5 is not marked passed until then |
| The SYS-009 semantics mapping gap (plan, E12 W7) | Semantics owner | G5 | `governance/semantics/` has no mapping for SYS-009. `connectors/assistant/mapping.ts` reads the vendor contract's `x-data-class` values and the citation forms in data-model §9. **Proposal:** a SYS-009 mapping entry that names those forms |
| DEC-F019-05 confirmation, with E09-08 | Security lead | G5 | Confirm that a cited source the user's read returns as refused **or not found** is an access failure (`denied`, with the AI permission test alert), as built in `source-check.ts` (Decision PF1) |
| OI-02: processing location and cross-region movement | Architect or security lead | G6 | Record SYS-009's processing location (MS-27) in the integration catalogue, and confirm that data movement across regions is off. Then set `CON11_PROCESSING_LOCATION=Australia` and `CON11_CROSS_REGION_MOVEMENT_OFF=true` |
| OI-05, OI-09: the AI spend cap's carrier | Product owner with the cost owner | G6 | Name the feature that builds the cap (NFR-AI-09, IT-76). Sandbox stays refused until `CON11_SPEND_CAP_IN_FORCE=true` rests on it (A-11) |

## Carried to other features

**Source:** the spec's coverage table and the task list (T037, T041). The carrier builds and tests each item; F-019 only records the hand-off.

| Item | Carrier | Gate | What is carried |
|---|---|---|---|
| FR-020 (withdrawn), NFR-AI-09, IT-76 | F-034 | G2 (carrier's spec) | The AI spend cap: metering, alerts at 70% and 90%, pause at the cap. **Source** Decision SF1 Q4, OI-05, OI-09 |
| FS-ASK-05 | F-028, F-029 | G2 (carrier's spec) | Asking in Teams and in Microsoft 365 Copilot. Its method **[Confirm]** is OI-01 |
| FS-ASK-07 | F-028 | G2 (carrier's spec) | Declining off-topic and opinion prompts: the assistant's own behaviour |
| NFR-AI-10, OI-11 | F-028 | G2 (carrier's spec) | The agent's prompts, topics and configuration, with the safety duties F-019 cannot build |
| Story 1 scenario 6 (web-app hop), FR-016 from the web app | F-028 | G2 (carrier's spec) | The Ask pane sends the request id. T-RID-01 here starts at the test client (analysis L5) |
| FS-AIC-02 | F-020 | G2 (carrier's spec) | AI labels on capture |
| FS-AIC-03 | F-020 | G2 (carrier's spec) | AI suggestions on capture: the field modes F-019 stores are read by F-020 |
| FS-AIC-05 | F-020 | G2 (carrier's spec) | The sentiment privacy gate |
| FS-BRF-04 | F-030 | G2 (carrier's spec) | AI labels on briefings |
| NFR-AI-02, NFR-AI-03 | F-036 | G7 | Vendor and training terms: platform evidence for the AI data-flow statement |
| SIM-M365-06 | F-036 | G7 | Correcting a mock after a sandbox difference: a release-candidate step |
| NFR-AI-11 | Product owner (a person) | G7 | AI approval before Production |
| NFR-AI-12, MS-29 | Product owner (a person) | G7 | Whether the baseline assistant (D7) counts as a new AI use; E09 review |
| NFR-INT-12, SIM-CON-09 | Tech lead (a person) | G7 | Connector certification before live (connector specification §12) |

**Not used, so not carried:** SIM-MCK-03, the Power Platform custom-connector route. CON-11 is a code connector (**Source**: the spec's coverage table). It is recorded here so the id is not lost.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | changed at plan (G2 note; PF1; PF2) | see `data-model.md` Sources used |
| `specs/019-assistant-connector-and-ai/tasks.md` | G4 | not recomputed (ticked boxes only) |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | G3, §8 extended by T042 | not recomputed |
| `specs/019-assistant-connector-and-ai/data-model.md` | G3, §12 extended by T042 | not recomputed |
