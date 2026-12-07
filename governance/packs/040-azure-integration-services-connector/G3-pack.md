Ready for review

# G3 pack — F-040 Azure integration services connector — prepared by agent for human review

Addressed to the architect (ADR-F040-01 to 03; P15 `trial` item), the security lead (threat model, DEC-F040-05 / OI-02, workflow rows in ADR-F040-03), the **compliance owner (OI-04, OI-05: answers asked for at this gate, per the G2 condition)**, the tech lead (OI-06, DEC-F040-04, DEC-F040-10) and the cost owner (LIC-013). Under waiver WVR-001 one person holds these roles. Prepared 2026-12-08 by the plan agent (role B04).

## 1. What you are approving

Hashes from `check_gate.py --hash`, taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/040-azure-integration-services-connector/spec.md` (unchanged since G2) | `a152ad18238547b40558255acaa04f6e4f7e2e9d9e5e435b6e11097dc7d2d201` |
| `specs/040-azure-integration-services-connector/plan.md` | `7285acde5dea716d19eaa4d21b967546b29b56c914affd9450206b54f92e6ee9` |
| `specs/040-azure-integration-services-connector/research.md` | `8e2dee2bab511f38948d936b7760cb214dcd1c84414fde63dd3092cdd08fe7f6` |
| `specs/040-azure-integration-services-connector/data-model.md` | `4b3f477863ea86b71d2ef23d71314fb8074da970bfb0cc96afb2770191bd39ea` |
| `specs/040-azure-integration-services-connector/quickstart.md` | `d1e20594986efe3a25a4bb3ba93d1ea5dbf9c39841acfe0d7138a999bbdc65f2` |
| `specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml` (1.0.0) | `042ab539ef965e38e60b3b8c46da790f3b78070ddf0f2b95c103f1319a23b327` |
| `specs/040-azure-integration-services-connector/contracts/messaging-port.md` (1.0.0) | `4bcf23b5ba2820e081dcb50399cf0452295013d3cc05820d300c6dc17789879b` |
| `specs/040-azure-integration-services-connector/contracts/messaging-seed.schema.json` | `2fe144577107a88fa359ceffb7c63e176b55de53b10157b4e149fde7d4035f9c` |
| `specs/040-azure-integration-services-connector/contracts/messaging-answer-key.schema.json` | `40e7ceee59050ad09ea99ab0615656084e84d9932d07a0eeaec838f853434033` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-01-rest-interfaces-no-sdk.md` | `aaf77c752d6c9169e736500e67f05c2a0be2b80bf3dcc52b418d07290171f2fa` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-02-held-aside-queue-for-malformed-messages.md` | `57458e786adcabff87ce81c87098836935eb0209c6f5a88b06a7b3417d50ec1c` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-03-enabled-workflow-list.md` | `39f104d6a9da78333d4057119865c820938e9bc34cf8cbd6800e78a2bd6d2e00` |
| `specs/040-azure-integration-services-connector/connector-specification.md` (D11) | `0f20695ca889cfc048527568760561338a74d42abc985624e4d0c0f9cc266e0e` |
| `specs/040-azure-integration-services-connector/mock-specification.md` (D15) | `daf607322696262e9d55b4b147cc695fb6dbbe0e38320d7358fbb5d3b5431389` |
| `specs/040-azure-integration-services-connector/threat-model.md` (D04) | `96e80a40dd4817eba088884a02628a34b71c6185a2e8a9875d19d2a564f78958` |
| `specs/040-azure-integration-services-connector/ring-fencing-residency.md` (D14) | `0dfb5977b9986a09c94cb642a861d425db9ad4f70dfcec152c406b38b5252c9a` |
| `specs/040-azure-integration-services-connector/nfr-verification-plan.md` (D05) | `5ab7b5f2bdbaed9d15bef068f5938017834013578f31214dd277bb0541e92345` |
| `specs/040-azure-integration-services-connector/test-strategy.md` (D07) | `4a5a3abc131e96ff591602e684854a9ec01b465a0efb08d4842d79f8838ea58e` |
| `specs/040-azure-integration-services-connector/cost-model.md` (D13) | `9fd40ef34afca9a4a4a39f47434bcba782ec1398de31f29a7121a251afb5baed` |
| `docs/architecture/architecture.md` (§3 three rows; new section 15) | `083a4243fc211a8422a31cf71527d77f221b1c1d57ad834c4f40acdbdd7b2c69` |

D12 (privacy assessment) is not produced: the spec's flag "scores, ranks, profiles or records opinion about a person" is No; the record-exposure question is in D14.

## 2. Summary in five lines

- CON-22 (`connectors/azure-integration/`): six operations plus `health` and `capabilities`, as the hub's service identity, over the Service Bus runtime REST interface and the Logic Apps request trigger with no SDK (ADR-F040-01). Keeps nothing between calls; exactly-once via the service's duplicate detection and a caller-held `alreadyReceived` list (DEC-F040-03).
- **Fails closed**: SYS-020 has `data_classes: []`, so every publish and workflow call is refused `forbidden` before any call. Tests use a test-only class override that works only in simulated mode (DEC-F040-06).
- Malformed messages go to one held-aside queue; messages delivered too many times go to the service's own dead-letter sub-queue. This is because the REST interface has no dead-letter call (ADR-F040-02, **[Confirm]**). Only listed workflows can be started; the sandbox list is empty (ADR-F040-03).
- Messaging mock on port 3448 with rules MSG-01 to MSG-12 and the five fault modes; it accepts the service identity only. Seed: 100 messages about Network General/Sensitive commitments, positions and risks (MSB rules); pack `2.10.0` → `2.11.0`, with all 25 seeds re-derived.
- Limits are test-only **Proposals** until OI-06 is answered. Sandbox is refused until the region (OI-03), the permission (OI-02) and the limits are recorded. Live is refused. Run cost in this build is zero.

## 3. Trace coverage

**Inferred** (read while writing; the traceability script was not run): every FR-001 to FR-029, NFR-001 to NFR-004 and SC-001 to SC-012 maps to a plan component and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests"). FR-013 is verified by review E12 (not yet run), not by a test. Out-of-scope IDs are as in the spec's coverage table. **Missing**: none known.

## 4. Review results

- **Observed** (2026-12-08):
  - `check_gate.py --gate G2 --feature 040` passed.
  - `check_gate.py --baseline` passed.
- **Not run**:
  - Contract parse and lint. A parser command needed a permission that was not granted, and Spectral is not installed, so the four contract files were checked by eye. Under DEC-F040-10, GTE-ARCH-03 is not marked passed.
  - The independent plan review (E02/E03).
  - E06, E09 (build-time AI flag, WVR-002) and E12 (connector specification). A builder does not arrange its own review, so these go to the coordinator before G3.
  - build, lint, type-check and tests: these are not applicable at plan, because no code changed.
- Critical/High findings: none known to the author.

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| **OI-04** data classes for SYS-020 (recommended `general` only) | Compliance owner | **G3** (G2 condition) | **Open: answer requested now** |
| **OI-05** may a message about a ring-fenced record be sent? (recommended option (c), most restrictive; see D14 §2 for its consequence) | Compliance owner | **G3** (G2 condition) | **Open: answer requested now** |
| DEC-F040-02: until OI-04 and OI-05 are answered, the seed and pack bump wait and run last in implement; the connector and mock go first | Compliance owner; tech lead | G3 / G4 | Open (answers) |
| ADR-F040-01, 02, 03 (03 answers OI-01) | Architect; security lead per workflow row | G3 | Proposed |
| P15: Azure integration services is radar `trial` | Architect | G3 | Condition |
| DEC-F040-04 test-only limits; OI-06 real values; `CON22_LIMITS_APPROVED` gate | Tech lead | G3; before sandbox | Proposed; OI-06 open |
| DEC-F040-05 entity-scoped Azure roles (OI-02) | Security lead | Record G3; approve before sandbox | Open |
| OI-03 sandbox region | Person running the sandbox | Before sandbox | Open |
| DEC-F040-01 pack 2.11.0; DEC-F040-03, 06, 07, 08, 11 | Product owner; architect; tech lead | G3 | Proposed |
| DEC-F040-12 unknown dead-letter reasons are not listed (assumption, most restrictive) | Architect | G3 | Proposed |
| DEC-F040-09 [Confirm] vendor facts | Architect (a person) | Before first sandbox run | Open |
| DEC-F040-10 contract parse (first implement task) and lint (G5) | Tech lead | Implement; G5 | Open |
| OI-F040-07 no semantics mapping spec for SYS-020 | Semantics owner | Before sandbox | Open |
| LIC-013 sandbox resources priced | Cost owner | Before a person creates them | Open |
| E09, E12 independent reviews | Coordinator | Before G3 approval | Not run |

## 6. Changes since last approval

- `spec.md` is unchanged since G2 (same hash).
- New: every plan-stage file listed in §1.
- `docs/architecture/architecture.md` changes:
  - three rows in §3 (connector, mock, SYS-020);
  - a new section 15 (context, containers, boundaries, flows, sequences S1 to S6 with their failure paths, rollback).
- Observed drift recorded, not changed: the spec's worked example names pack 2.5.0, but this branch is at 2.10.0. The spec's own rule ("minor increase of the base at plan start") gives 2.11.0 (DEC-F040-01).

Waiting for human decision on G3.
