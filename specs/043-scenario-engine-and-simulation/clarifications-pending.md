# Pending Clarifications: Scenario Engine and Simulation Support

**Status**: Needs input on two open items (O3, S1), both owned by someone else and both dated. O1 and O2 were decided at the plan gate (2026-12-01). Every question raised at clarify (Q1 to Q5) is decided.

- **Decided at G2**: Q1 to Q5, by the product owner on 2026-12-01 (`review/spec-feedback-1.md`). Under WVR-001 the product owner also holds the security lead, compliance owner and tech lead roles. Each answer is recorded in `spec.md` under `## Clarifications`, and no `[NEEDS CLARIFICATION]` marker remains. The options stay below as the record of what was weighed.
- **Decided at G3**: O1 (option B) and O2 (option A, plus week offsets on `closes_at` and `new_at`), by the product owner on 2026-12-01 (`review/plan-feedback-1.md`, PD-01, PD-02, CHK018).
- **Open, to be decided later**: O3 (roadmap gap: sandbox play; before F-036 reaches G3) and S1 (data classes for government mail, calendar and Teams; before F-017 reaches G3). Each has an owner, options and a recommended default.

Clarify run: headless, 2026-12-01. Decisions applied: 2026-12-01.

## Q1. Who builds the consultation and submissions portal mock (SYS-023)?

**Decided**: Option A, by the product owner, 2026-12-01. Applied in FR-021 and Story 3 scenario 5.

**Where**: FR-021; Story 3 scenario 5.

**The two sources**: The F-043 brief includes "the government apps mock" (SIM 5.5), and SIM 5.5 lists the consultation and submissions portal as one of its parts. The F-037 roadmap entry says: "Connectors CON-15 and CON-16 with their mocks (SIM sections 5.4 and 5.5)". Both features name the same mock. **Source**: `features.yml` F-037 and F-043 entries; SIM 5.5 @ SIM v1.5; SYS-023 @ Catalogue v2.7.0.

**Why it matters**: If both features build it, there are two portal mocks. If neither does, IT-53 and FS-R2-05 have nothing to run against.

| Option | Answer | Implications |
|---|---|---|
| A | F-037 builds the portal mock with its CON-16 connector and seed. F-043 builds the government side: lodging submissions through scenario steps and by a person | Matches the roadmap rule that each connector feature builds its own mock and seed. F-043 cannot prove lodging until F-037 lands; until then those steps report "target not present" |
| B | F-043 builds the portal mock now (wave W1). F-037 builds only the CON-16 connector and its seed against it | The portal exists earlier. F-043 then needs a mock specification (D15), and F-037's roadmap entry needs a person to change it |
| C | Split by side: F-043 builds lodging (`POST /gov/submissions`), F-037 builds reading (receipt and status) | Two features share one mock contract, so the risk of drift is highest |

**Recommended default** (at clarify): **A**.

## Q2. Which feature adds each mock's intake for engine events?

**Decided**: Option A, by the product owner, 2026-12-01. Applied in FR-011, A-02 and SC-001. The sentence that tells each later mock feature to add its intake is a roadmap edit for a person (`review/impact.md`).

**Where**: FR-011; Assumption A-02; Edge case "A target is not in the run".

**The facts**: The engine plays events "through the mocks' control endpoints" (SIM-RT-08). The F-002 control interface offers create, reset, fault, status and operation, and nothing that receives "an email arrives from government", "an invite is accepted" or "this user moves scope" (**Observed** in `mocks/shared/mock-control-server.ts`). The target mocks are built by later features: identity (F-004), records (F-005), documents (F-007), security monitoring and privileged access (F-008), scheduled jobs (F-012), mail and calendar (F-017), assistant (F-019), reports (F-027), Teams (F-032), feeds and portal (F-037). F-043 is in wave W1 and depends only on F-002 and F-003.

**Why it matters**: This sets what "done" means for F-043. It decides whether F-043 changes other features' mocks, and whether each later mock feature must accept engine events.

| Option | Answer | Implications |
|---|---|---|
| A | F-043 defines the event set, what each event asks of its target, and the shared simulated-time and fault controls. Each mock's own feature adds the intake for its events and a sample scenario proving it. F-043 is proven against the shared controls and a test-only target. An event into a target not yet built reports "target not present" | F-043 can finish in W1. Each later mock feature carries a little more work. Every event type is fully proven only when its target mock lands; F-036 checks the whole set |
| B | F-043 adds the intake to every mock that exists when F-043 is built, and to the shared framework for the rest | More is proven early, but F-043 changes other features' mocks, with a risk of rework when they land |
| C | Move F-043 after F-004, F-008, F-017, F-032 and F-037, so that it proves every event end to end | Complete proof in one feature, but the scenario engine arrives in W2. Features built before it have no engine for their timed scenarios. Needs a roadmap change by a person |

**Recommended default** (at clarify): **A**.

## Q3. Which services does the direct-call proxy front while the direct-call list is unconfirmed?

**Decided**: Option A, by the product owner, 2026-12-01. The direct-call list is a setting, and an empty list fronts nothing else. Applied in FR-026 and FR-027. The list itself (SIM Q13, NFR N21) stays open with UST architecture and the client's cyber team.

**Where**: FR-026, FR-027; Story 4 scenario 4.

**The facts**: SIM-DIR-01 says every direct call the design allows shall be listed, marked **[Confirm list, Q13]**. NFR open item N21 is the same question, for UST architecture and the client's cyber team. SIM-DIR-03 says the web app may reach only the identity service and the services on the list. **Source**: SIM-DIR-01, SIM-DIR-03, SIM Q13 @ SIM v1.5; NFR-INT-06, N21 @ NFR v1.5.

**Why it matters**: The proxy cannot be shown fronting a real direct call until one is listed. Guessing a list would invent an interface (GR-B1).

| Option | Answer | Implications |
|---|---|---|
| A | The proxy fronts whatever services the direct-call list names, held as a setting. Until the list is confirmed, it is proven against the identity service mock, which the web app may always reach (SIM-DIR-03), and a test-only stand-in. An empty list means it fronts nothing else | No direct call is invented, and the proxy is ready when the first one is listed. The first feature that adds a direct call proves its own calls through it |
| B | The plan for F-043 proposes a direct-call list now, for UST architecture and the client's cyber team to confirm at G3 | The proxy is proven against real candidates sooner, but the list is decided inside a simulation feature |
| C | Take the proxy out of F-043 until Q13 is answered | Nothing to build now. IT-45 cannot run, and SIM-DIR-02 stays unmet until a later feature picks it up |

**Recommended default** (at clarify): **A**.

## Q4. Is the timing mode in a scenario file fixed, or chosen when the run starts?

**Decided**: Option A, by the product owner, 2026-12-01. Applied in FR-004 and Story 1 scenario 22.

**Where**: FR-004; Story 1 scenarios 14 and 22.

**The facts**: The SIM 7.3 example puts `mode: fast` inside the scenario file; that key is the timing mode (spec Decision D-07). SIM-RT-08 says the engine plays "the same scenario file" in both environments. FR-014 and Story 1 scenario 14 play the same file in fast or step timing mode, and FR-018 has the pipeline run scenarios in fast timing mode. No source says whether the file's timing mode can be changed at the start of a run. **Source**: SIM 7.3, SIM-RT-03, SIM-RT-08 @ SIM v1.5.

**Why it matters**: If the timing mode is fixed, a presenter needs a second copy of a scenario to step through it, and the copies can drift apart. It also decides how the run report records the timing mode.

| Option | Answer | Implications |
|---|---|---|
| A | The file's timing mode is the default. Whoever starts the run may choose another. The report names the one used | One file serves the pipeline (fast) and the presenter (step). Matches SIM 7.3 and SIM-RT-08 |
| B | The file's timing mode is fixed. To play in another, copy the file | Simple, but copies drift, and FR-014 has to compare two files |
| C | The file names no timing mode. It is always chosen at the start | Departs from the SIM 7.3 example |

**Recommended default** (at clarify): **A**.

## Q5. Is a time limit in an expected result measured in simulated time or real time?

**Decided**: Option A, by the product owner, 2026-12-01. Applied in FR-013 and Story 1 scenario 23.

**Where**: FR-013; Story 1 scenario 23.

**The facts**: The SIM 7.3 example has `within_minutes: 30` in an expected result. In fast timing mode a working week plays in about 30 minutes (SIM-RT-03), and in step timing mode real time between events depends on the presenter. No source says which clock the limit uses. **Source**: SIM 7.3, SIM-RT-03, SIM-RT-07 @ SIM v1.5.

**Why it matters**: It decides the result of every timed expectation. In real time, the same scenario would pass in fast timing mode and fail in step timing mode, which breaks repeatability (FR-014, NFR-004).

| Option | Answer | Implications |
|---|---|---|
| A | Simulated time, measured from the step the limit refers to | Same result in every timing mode, so FR-014 holds. A pass is not evidence for a real-time performance target, which NFR-005 already says for environment mode `simulated` |
| B | Real time | Fails in step timing mode, and in fast timing mode only very short limits can be met |
| C | Each expected result names its clock | More flexible, but adds a field to every expectation, and writers will get it wrong |

**Recommended default** (at clarify): **A**.

## O1. Is the five-minute start target confirmed?

**Status**: **Decided: option B**, by the product owner, 2026-12-01 (PD-01). Story 5 scenario 1 reads "reports the time taken"; the five minutes binds at F-048. **Owner**: Product owner.

**Where**: NFR-002; Story 5 scenario 1; SC-006.

**The facts**: SIM-MCK-14 sets "ready within five minutes" and is marked **[Proposed]** in the source. The Local pack size it relies on (SYN 9.1) is also marked Proposed. Constitution P12 says proposed targets are not binding until confirmed. **Source**: SIM-MCK-14 @ SIM v1.5; SYN 9.1 @ SYN v1.3; P12 @ constitution v1.1.0.

| Option | Answer | Implications |
|---|---|---|
| A | Confirm five minutes as a binding target for the local environment | NFR-002 and SC-006 become a MUST, and a slow start fails the build |
| B | Keep it as a measured goal: the start time is recorded and reported, but missing it does not fail the build, until the full Local pack (F-048) exists | The target is checked against the real pack size before it binds |
| C | Set a different figure | Needs a source for the figure; none exists in the baseline |

**Recommended default**: **B**. The full Local pack does not exist yet, so binding the target now would test against a pack of the wrong size. Easy to reverse at F-048.

## O2. How does a day-and-time step map to a date?

**Status**: **Decided: option A**, by the product owner, 2026-12-01 (PD-02, CHK018, CHK019): the Monday-to-Sunday week that contains T, whatever weekday T is; a step before T plays at once in fast timing mode; `closes_at` and `new_at` take a `+1w` to `+26w` offset. **Owner**: Test lead.

**Where**: FR-005; Story 1 scenario 27.

**The facts**: The SIM 7.3 example times steps as `"Mon 09:00"`. SYN-TIM-01 stores every pack date as an offset from T, the simulation's "today", re-based at each load or reset. No source says which Monday `"Mon"` means relative to T, or, in live timing mode, when on the real clock the first event plays. **Source**: SIM 7.3, SIM-RT-03 @ SIM v1.5; SYN-TIM-01 @ SYN v1.3.

| Option | Answer | Implications |
|---|---|---|
| A | The scenario week is the working week that contains T (Monday of that week, Canberra local time). In live timing mode the first event plays at its time in that week, or at once if that time has passed | Pack items dated "last six weeks" stay in the past relative to the scenario. A step can fall before T |
| B | The scenario week starts on the first Monday on or after T. In live timing mode the first event plays at its real-clock time in that week | No step falls before T, but in live timing mode a run may wait days for its first event |
| C | Each scenario file names its anchor (for example `week_of: T`) | Explicit, but adds a field the SIM 7.3 example does not have |

**Recommended default**: **A**. It keeps the pack's relative dates true and lets a live-timed run start the same day.

## O3. Roadmap gap: no feature builds sandbox play for the engine

**Status**: Open. **Owner**: Product owner. **Decide by**: before F-036 reaches G3.

**Where**: Coverage rows SIM-RT-05 and SIM-RT-08 (environment mode `sandbox`).

**The facts**: SIM-RT-05 and SIM-RT-08 require the engine to play the same file in environment mode `sandbox` through Microsoft Graph and the mock hub's control endpoints. F-043 is out of scope for anything that needs a real tenant (F-043 brief). F-036 readies the sandbox suite for a person, but no roadmap entry says who builds sandbox play for the engine. **Source**: SIM-RT-05, SIM-RT-08 @ SIM v1.5; `features.yml` F-036 and F-043 entries.

| Option | Answer | Implications |
|---|---|---|
| A | Add sandbox play for the engine to F-036's brief | One feature readies the whole sandbox suite. A roadmap edit for a person |
| B | A new roadmap feature after F-036 | Keeps F-036 smaller; one more feature to plan |
| C | Leave sandbox play unbuilt for the pilot | The pilot runs on mocks only (manifest decision 2), but the SIM-RT-05 and SIM-RT-08 sandbox halves stay unmet |

**Recommended default**: **A**. F-036 already readies the sandbox suite that sandbox play serves.

## S1. Source gap for the architect: higher data classes into mail, calendar and Teams

**Status**: Open (noted at G2 by the product owner). **Owner**: Architect (catalogue owner). **Mostly affects**: F-017 and F-018 (mail connector and capture), F-032 (Teams). **Decide by**: before F-017 reaches G3; the catalogue owner confirms the SYS-002 and Teams (SYS-003) entries by then.

**Not a `[NEEDS CLARIFICATION]` marker**: F-043 is not blocked. It plays each item with the class the pack gives it.

**The sources**:
- SIM 5.5 row "Correspondence": "PDF letters attached to emails from Gov-Sim, with a restricted marking on some". IT-06: "Email save with restricted letter … Document lands in the restricted folder with label". **Source**: SIM v1.5.
- Catalogue v2.7.0 lists the classes that "MAY be sent to or read from the system": SYS-002 Outlook mail `["general", "general-personal", "sensitive"]`; SYS-003 Microsoft Teams `["general"]`; SYS-021 Outlook calendar `["general", "general-personal"]`.
- The pack's transcripts carry the pack's class (`general-personal`, `sensitive`, possibly `restricted`), and invite bodies may be `sensitive`.
- SIM-MCK-10: "Each mock shall record every field it receives. A test shall fail if a mock receives a field whose data classification that target is not approved to receive." **Source**: SIM v1.5.

**Practical difference**: Under SIM-MCK-10, a mail, calendar or Teams mock that receives these plays fails its data-class test. When the hub saves such an email, CON-02 reads a `restricted` attachment from a target the catalogue does not list for `restricted`, so a data-class check built on the catalogue would refuse IT-06.

**How the sources rank**: Under A4 rule 1, the approved baseline (SIM) ranks above the registers in `governance/semantics/`. This is recorded here for the catalogue owner to confirm and to update the SYS-002, SYS-003 and, if needed, SYS-021 entries. The agent does not edit the catalogue, which is human-owned.

| Option | Answer | Implications |
|---|---|---|
| A | Update the catalogue: SYS-002 adds `restricted`; SYS-003 adds the classes transcripts carry; SYS-021 adds `sensitive` if invite bodies may carry it | Matches SIM 5.5 and IT-06; the connectors' features design for those classes |
| B | Keep the catalogue as it is, and have the pack class government letters, transcripts and invite bodies no higher than the catalogue allows | IT-06 changes meaning; a baseline scenario is weakened |
| C | Keep the catalogue, and have the mocks accept the higher classes only for engine-played items | A behaviour only in the mock, which SIM-MCK-09 calls a defect |

**Recommended default**: **A**, because the baseline ranks higher (A4 rule 1).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/spec.md` | F-043, after plan feedback 1 | `cd55dda472ea` |
| `specs/043-scenario-engine-and-simulation/review/plan-feedback-1.md` | Plan feedback 1, 2026-12-01 | `0a0337458382` |
| `specs/043-scenario-engine-and-simulation/review/spec-feedback-1.md` | Spec feedback 1, 2026-12-01 | `243ab24e2a9e` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `54fc883f1800` |
| `.specify/memory/constitution.md` | 1.1.0 | `9d434b4e4a81` |
| `features.yml` | Backlog, 1 Dec 2026 | `9dd2af7a712e` |
| `mocks/shared/mock-control-server.ts` | As merged (F-002) | `b97b249ead10` |
| `governance/prompts/A4-context-and-source-handling.md` | A4 2.7.0 | Loaded via CLAUDE.md |
