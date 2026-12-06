# F-017 sandbox handoff — what a person runs and decides (T038)

**Needs input.** Everything F-017 built was tested in simulated mode only, against the two Outlook mocks, with no tenant (AGENTS.md). This note lists what a person must run in sandbox mode, what must be settled before that first run, the decisions named people owe before G5, and what the spec carries elsewhere. Nothing here was run by the agent. Labels: **Source** (with ID), **Proposal**, **Assumption**.

## 1. Sandbox runs (a person, in the UST simulation tenant)

| Run | What | Pass when | Source |
|---|---|---|---|
| T-PAR-01 | The same contract suites (`tests/contract/outlook-mail-contract.test.ts`, `tests/contract/outlook-calendar-contract.test.ts`) and the read, change, subscription and notification suites, with `CON02_MODE=sandbox` and `CON03_MODE=sandbox` and the sandbox addresses set | Every case behaves as in simulated mode; any difference is fixed **in the mock** (the mock follows the real service), then the simulated suites re-run | US7-s4; SIM-M365-06; SIM-MCK-09; FR-016 |
| Access rules | The access-plant and probe cases against the real service | Another user's message or event is never returned | NFR-INT-11 (a mock is early warning, never proof) |

The mocks copy the rules; the real service is the evidence (NFR-INT-11, NFR-RF-04).

## 2. Before the first sandbox run

| ID | Item | Owner | By |
|---|---|---|---|
| DEC-F017-11 | [Confirm] vendor facts: R-02 (immutable ids with `Prefer: IdType="ImmutableId"`), R-03 (`$expand` with `$select` on attachments, `contentBytes` limits), R-06 (subscription lifetime 4,230 minutes, validation timing), the delta-token lifetime (DEC-F017-20) | Architect | Before sandbox |
| OI-F017-03 | No on-behalf-of exchange exists in this repository (F-004), so neither connector can get a delegated Graph token in sandbox. Options: (a) add it to F-004 or a small new feature at replanning; (b) a person supplies a delegated token by hand. Recommendation (a) | F-004 owner; security lead | Before the first sandbox run |
| OI-01 | Both delegated scopes (mail read, calendar read, own account) are `proposed` in the permission register. The security lead approves the register entries, with their consent records (MS-06). The register is human-owned; no scope string is in code (DEC-F017-17) | Security lead | Before either connector is used outside simulated mode |
| OI-03 | SYS-002 and SYS-021 have no recorded tenant location; `check_residency.py` warns. The catalogue owner records it (must be Australia) | Architect (catalogue owner) | Before sandbox use |

## 3. Decisions for named people before G5

| Item | Decision needed | Owner | By |
|---|---|---|---|
| P5 lint | Contract lint (Spectral) is not run: Spectral is not installed and `.spectral.yaml` is human-owned. Options: (a) install and lint; (b) accept the gap until G5. Recommendation (a). Parse is covered by T-CTR-00. pr feedback 1 item 5: carried, not blocking; a person runs Spectral on the two Graph slices at G5 | Tech lead | G5 |
| DEC-F017-19 | Attachment ceiling value: **Proposal** 4,194,304 bytes (`CON02_ATTACHMENT_CEILING_BYTES`), lowered but never raised | Architect | G5 |
| DEC-F017-23 | Lookup time limit value: **Proposal** 1,000 ms (`CON03_LOOKUP_TIME_LIMIT_MILLISECONDS`), lowered but never raised | Architect | G5 |
| DEC-F017-21 | Confirm that a `removed` change bypasses the privacy skip with `eventRef` and `changeType` only | Security lead | G5 |
| DEC-F017-20 / C-03 | Accept the residual of a delta token unknown at Outlook (410 → `bad_data` `delta_expired`, the caller re-reads the window) | Security lead | G5 |
| T013 dependency-cruiser | The dependency-cruiser case of `tests/security/outlook-mock-security.test.ts` passes (**Observed**, every-Outlook-file run of T036); no gap was recorded. Nothing to decide unless the reviewer finds one | Tech lead | G5 |
| T016 | Decided 6 Dec 2026 (pr feedback 1 items 1 to 3, after convergence feedback 1 item 1): F-014 takes 2.6.0; F-017 takes **2.7.0**. F-017 stays at 2.5.0 on this branch until it is rebased on the merged F-014; then `pack.json` and the F-006 and F-009 pins go to 2.7.0 (CR-F017-05, `change-requests.md`), `npm run generate`, `npm run validate` and `npm test` pass, the coordinator reviews the regenerated `sys-002`, `sys-021` and answer-key diff, and the product owner records the `sys-001` version-only directory review. The two named version tests fail on this branch until then (notes, "Code gate decision 1") | Coordinator; product owner for the `sys-001` review | Before merge, after F-014 merges |
| Gitleaks | Not installed in the agent's session: a person runs `gitleaks` with `.gitleaks.toml` (pr feedback 1 item 5) | A person (tech lead) | G5 |
| D-21c | **Proposal**: a second file attachment in the pack, in another placeholder scope, so both probe users try all five Outlook sub-doors both ways | F-003 owner | Optional |

## 4. Pending spec change for G5

The Story 1 scenario 8 wording that T002 recorded in `implementation-notes.md` ("Pending spec changes") is **not applied**: `spec.md` is unchanged (T002 hash `75e5dc642c22`). The product owner re-approves `spec.md` with the change at G5.

## 5. Carried elsewhere (spec coverage)

| Item | Status in F-017 | Where it is carried | Owner |
|---|---|---|---|
| FR-019 / US7-s5 | **Partial**: F-017 has no HTTP route, so T-RID-01 starts at the gateway | The web app → backend-for-frontend hop: F-018, which adds the routes (analysis U1) | F-018 |
| Gateway user reference (pr feedback 1 item 5) | **Input for F-018**: `forUser({ reference, token })` in `services/bff/src/outlook/mail-gateway.ts` and `calendar-gateway.ts` takes the caller as already validated, and in simulated mode maps `reference` to that user's run token. Every F-018 route **must take `reference` only from the `oid` claim of the token F-004 has validated**, never from a path, query, body or header. A route that passes any other value would read another user's mail or calendar. **Proposal**: F-018's plan names the route test that shows a request naming another user's reference is refused | F-018 | F-018's plan gate |
| FS-CAP-06 to FS-CAP-10 | Not built here | F-018 | F-018 |
| SIM-CON-09, NFR-INT-12 | Not run | Certification at a client | Client environment |
| SIM-MCK-02 | Not built here | F-011 | F-011 |
| SYN-SEED-06 | Not built here | F-019 | F-019 |
| NFR-PRV-01 | Drafted (`privacy-assessment.md`) | The privacy review | Compliance owner |
| NFR-RF-03 | Met: no standing support access is created | — | — |
| NFR-AI-11, NFR-AI-12 | Not triggered: no AI service | — | — |
| OI-04 | Capture option O1; a change request if option (b) | UST architecture; product owner | Before F-018 plan |
| OI-05 | Notification mail to hub users | F-032, at replanning | Product owner; security lead |
| OI-07 | No recorded request limit for SYS-002 / SYS-021; NFR-002 headroom is F-036's, never marked passed | F-036 | Architect (catalogue owner) |
| OI-08 | Work with no user present for calendar reads (source conflict); F-017 makes no such read | Security lead | Before F-018 adds calendar matching with no user present |
| OI-09 | Restricted mail (Q3) leaves IT-06 and the Correspondence row without input | Catalogue owner; product owner | Before F-018's spec gate |

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2 approved | `75e5dc642c22` |
| `specs/017-outlook-mail-and-calendar/checklists/open-items.md` | plan feedback 2 | `b008d4281aa6` |
| `specs/017-outlook-mail-and-calendar/tasks.md` | G4, with this run's ticks | `697da10a392c` (before the T038 tick) |
| `specs/017-outlook-mail-and-calendar/implementation-notes.md` | this run | — |
