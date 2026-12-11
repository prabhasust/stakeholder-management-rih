# Hand-off for a person: checks before live, open decisions and carried requirements (F-037, T070)

**Needs input.** F-037 is built and tested in simulated mode only. There is no sandbox for CON-15 or CON-16: no real public source is approved (SIM Q7, OI-03) and the catalogue lists no vendor test system for either. Everything below is for a named person, or is carried to a named feature or person. The agent did none of it. No sign-in to a tenant, no connector set to `sandbox` or `live`, and no register or catalogue change was made.

Labels: **Source** (with id), **Assumption**, **Proposal**. **ASSUMPTION (gates):** a check that can only run at a client, in its Test environment, before live is due at G7, where a release is judged. A decision on a register, a contract or the catalogue that the build waits for is due at G5, the code gate. A requirement carried to another feature is due at that feature's G2, when its spec is approved, or at its G3 when the item is a plan decision. The same convention F-019 used in its hand-off.

## Checks for a person

Nothing here can run until a real source is approved. Until then `settings.ts` refuses `sandbox` with the SIM-SBX-03 reason and refuses `live` outside a client environment (**Source** FR-014, SIM-SBX-03, NFR-INT-05). The simulation is early warning, never proof (**Source** NFR-002, NFR-INT-11).

| Item | Owner | Gate | What to do and record |
|---|---|---|---|
| CON-15 §12: the approved source is named and listed (NFR-INT-02, NFR-INT-04) | Tech lead with the client's integration owner (persons) | G7 | Name each real public source, get it approved by Enterprise Architecture, Cyber Security and Information Management, and put it on the approved source list setting. Until it is listed the connector refuses it (`source_not_approved`) |
| CON-15 §12: the contract is re-checked against the real interface | Tech lead | G7 | Compare the real feed's format, paging, time semantics (inclusive or not), limits, error bodies and authentication with `contracts/public-feeds-mock.openapi.yaml`, which copies SIM 5.4 only (CON-15 §10). Record each difference and correct the mock by change request (SIM-MCK-17) |
| CON-15 §12 and CON-15 §10: what a real directory publishes | Tech lead | G7 | Find out whether it publishes change records or only current entries (research R-04), and whether a real feed ever puts 200 or more items at one instant, which ends a read with `no_progress` (ADR-F037-03). Record the answer; change the read position rule if either differs |
| RF-F037-01 and CON-15 §12: the processing location is recorded | Compliance owner | G7 | Record each source's processing location as Australia, or decide whether a source outside Australia may be read when only `public` values are sent. Until then `processingLocation` other than exactly `Australia` keeps the source refused (FR-018, T-LOC-01) |
| SIM-SBX-03 and CON-15 §12: fault behaviour shown in the client Test environment | Test lead | G7 | With no sandbox, show in the client's Test environment what the five mock fault modes show here: down, slow, throttled, bad data and duplicate. Record each result against the mock's. A difference is a correction to the mock, not a pass |
| CON-15 §12: limits set from the real source | Tech lead | G7 | Replace the test-only limit (A-05, 10 requests a second) with the real source's published limit in `connectors/public-sources/limits.ts`, by change request, and re-run `tests/unit/public-sources-limits.test.ts` |
| CON-16 §12 and OI-04: the class of the receipt identifier is settled before any real call | Catalogue owner and compliance owner | G7 | Decide whether the identifier stays `public` for sending only, or SYS-023 lists `general`. Until then it is handled as not published (DEC-F037-16): sent only to the portal that issued it, never logged, loopback mock only. This is H2 of `tasks.md` |
| CON-16 §10 and CON-16 §12: what a real portal does | Test lead | G7 | Show whether a real portal lets a service identity read a receipt lodged by a person, and record its real receipt format and status values (P-07 is a Proposal). Show again that nothing in the hub lodges (FR-006, NFR-INT-13) |
| NFR-INT-11: access rules proved on real services | Security lead | G7 | The mocks apply a copy of the access rules, which is early warning. Evidence for the service identity of each connector, and for "only the reading identity reads", comes from the real source or portal and the real identity service |
| SIM-MCK-09 and SIM-MCK-17: parity of each mock with its real source | Tech lead | G7 | Review `mocks/sys-013-public-feeds/description.ts` and `mocks/sys-023-consultation-portal/description.ts` when a real source is approved, and write the review into the mock specifications |
| H1: the version-only review records for the re-derived identity seed and change records | Product owner | G5 | Write the two records under `governance/approvals/` that `implementation-notes.md` ("Failures left for a person") names by generation id and hash. Every task that starts the whole system waits for them (T024, T025, T027, T058, T059, T063, T064, T065, T066, T074) |
| H3: the secret scan, if the agent's session could not run it | A person | G5 | Run the repository's secret scan and record the result (T075) |
| H4: OI-02, the SYS-023 purpose text and the F-045 description | Product owner and catalogue owner | G3 (F-045's plan) | See the carried row for OI-02 below |

## Carried elsewhere

**Source:** the spec's scope table (`spec.md`, "Scope coverage") and its open items. The carrier builds and tests each item; F-037 only records the hand-off. A row is here when the spec marks the id out of scope or covered in part. An id the spec marks covered and that this feature fully builds is not listed.

| Item | Carrier | Gate | What is carried |
|---|---|---|---|
| FR-019, SIM-MCK-09, SIM-SBX-03, SIM-PRN-09, NFR-002 | Test lead, in the client's Test environment (a person) | G7 | Parity of the connectors and mocks with the real sources is proved at the client, not here. The connector specifications (§10, §12) say what the simulation cannot prove. The checks are listed above |
| SIM-CON-09, NFR-INT-12 | Tech lead (a person) | G7 | Certification before live (each connector specification §12): a person's act at a client. Live is out of scope |
| SIM-CON-07, SIM-CON-08 | Test lead (a person) | G7 | Sandbox runs of the connector tests. None exists (SIM-SBX-03); the same cases are run in the client's Test environment |
| NFR-INT-02 | Enterprise Architecture, Cyber Security and Information Management (persons at the client) | G7 | Approval of each real source before live |
| SIM-MCK-02 | F-011 | G2 (carrier's spec) | Deploying the mock hub to Azure. Neither mock here is deployed (NFR-INT-10); `tests/security/public-sources-deployment.test.ts` shows no deployment file names them |
| SIM-M365-01 to SIM-M365-05 | F-017, F-032 | G2 (carrier's spec) | The Microsoft mocks: mail and calendar (F-017), Teams (F-032). The two mocks here are not Microsoft services (SIM A11) |
| SIM-M365-06 | F-036 | G7 | Correcting a mock after a difference found at a client: a release-candidate step, as F-019 carried it |
| SYN-SEED-06 | F-019 | G2 (carrier's spec) | The assistant mock's seed. Neither mock here is the assistant |
| NFR-AI-08 | F-019 | G2 (carrier's spec) | Applies to the assistant, not to this feature. Feed text is data and is returned unchanged (T-INJ-01) |
| FS-R2-05, IT-53, OI-01 | Product owner (a person) | G2 (replanning) | The submissions tracker ("submission tracked with due date; receipt stored", showcase step 14 "a submission is tracked"). It is not in the pilot build and no feature carries it; replanning names one. FR-005 gives the read |
| OI-05, SYN content type 13 (drafts and review comments) | Product owner (a person) | G2 (replanning) | Drafts and review comments in Word and PDF have no carrying feature. The final form and the receipt are covered here |
| FS-R2-14, IT-50, IT-51, SIM 5.4 fault modes | F-044 | G2 (carrier's spec) | The function behind the directory read: raising a suggestion, the steward's decision, flagging a change as conflicting (person not in the hub, contradicts a confirmed record). F-037 provides the reads and the two feed modes |
| NFR-PRV-01 | F-044 | G2 (carrier's spec) | Privacy review of contact updates. FR-010 limits what is sent and classes the people fields |
| FS-R2-19, IT-52 | F-045 | G2 (carrier's spec) | The policy function: listing, linking by suggestion to issue and people |
| IT-71, IT-72, IT-73 | F-044, F-045 | G2 (carrier's spec) | "No duplicate suggestions" and "one item in the hub", end to end. The connector returns an item once and reports a duplicate (FR-015) |
| FS-ACC-03, SIM §8 steps 13 and 14 | F-044, F-045 | G2 (carrier's spec) | The scope of a hub record made from a seed item, and what the audience sees at "Someone has moved" and "A consultation opens". The data and the reads are here (US4-16) |
| NFR-AVL-11 | F-012 | G2 (carrier's spec) | Support alerting on a failed job. The connector rejects a malformed item and reports it; alerting is the background service's |
| BI-21 | F-047 | G2 (carrier's spec) | The integration console, which shows the health of both connectors (FR-011) |
| IT-101, IT-127 | F-036 | G7 | The whole-suite run and the whole-system "hub never writes" run. This feature proves both for its two mocks (T-OFF-01, T-LDG-03) |
| SYN-SAF-01, SYN-SAF-02, SYN-SAF-06, SYN-SAF-09, SYN-SAF-10 (screening against a real list) | F-036 | G7 | BASELINE-MANIFEST decision 5. The synthetic names are screened against the project's own list here |
| SIM 5.5 rows for government mail and calendar, government-hosted meetings and correspondence | F-043, F-017, F-032 | G2 (carrier's spec) | Played by the scenario engine into the mail and calendar mocks and the Teams mock. Not CON-15 or CON-16 |
| SYN 7.3 (pilot volumes of 45, 25, 15 and 30 changes over 24 months) | Product owner (a person) | G2 (replanning) | The Pilot pack is not built in this build (F-048 out of scope). The Local pack seeds the minimums of FR-024 |
| OI-02 | Product owner and Catalogue owner | G3 (F-045's plan) | Change requests to the SYS-023 `purpose` text and the F-045 description, to match Decision Q1: CON-15 reads open consultations and CON-16 reads a submission's receipt. Until then F-045 plans against CON-15 for consultations |
| OI-03, NFR-INT-04 (approving the real list) | Client | G7 | Real approved public sources and their formats (SIM Q7). The simulated list holds the two mocks only |
| OI-04 | Catalogue owner and Compliance owner | G7 | The class of the receipt identifier, before any sandbox or live use of CON-16 (H2) |
| RF-F037-01 | Compliance owner | G7 | Whether a public source outside Australia may be read when only `public` values are sent. Refused until decided |
| DEC-F037-20 | F-045 planner and architect | G3 (F-045's plan) | How a job in F-045 reads an engine run for the showcase: the credential `ScenarioRun.connectorAccess()` hands out is in process only (ADR-F037-05) |

**Not used, so not carried:** IT-40 (applies to connectors with a sandbox; these have none), SYN 9.6 access plants (defined for the Microsoft mocks, IT-109; public items have one audience, Q2). They are recorded here so the ids are not lost.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` | G2 | not recomputed |
| `specs/037-public-feeds-and-consultation/connector-specifications/CON-15.md`, `CON-16.md` | G3, section 10 and section 12 | not recomputed |
| `specs/037-public-feeds-and-consultation/plan.md` | G3, "Decisions and waivers" | not recomputed |
| `specs/037-public-feeds-and-consultation/tasks.md` | G4, "Human actions" | not recomputed (ticked boxes only) |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | merged, the pattern and the gate convention | not recomputed |
