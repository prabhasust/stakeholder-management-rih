Needs input

# G3 pack — F-040 Azure integration services connector — prepared by agent for human review (revision 2, after plan feedback 1 and 2)

**Order of approval**: first G2 again (the spec changed; see `G2-pack.md`), then this gate.

Addressed to the architect (ADR-F040-01 to 04; P15 `trial` item), the security lead (threat model, ADR-F040-04, workflow rows in ADR-F040-03), the compliance owner (findings F-1 to F-5 in D14), the product owner (DEC-F040-07, -13) and the cost owner (LIC-013). Under waiver WVR-001 one person holds these roles.

## 1. What you are approving

Hashes from `check_gate.py --hash` (**Observed**, after the last edit to each file).

| File | SHA-256 |
|---|---|
| `specs/040-azure-integration-services-connector/spec.md` (changed; awaiting G2) | `9975a6e7c9988522183a06297c17758488373c6eb2381f622be7c159bf13d143` |
| `specs/040-azure-integration-services-connector/plan.md` | `fb6fbbad3d492575c1ef7cfc19623b4eeb1366e6f43da8b0355bac093a4a38d1` |
| `specs/040-azure-integration-services-connector/research.md` | `a50117655467a8b8335fed3681f187b242e0c92f5667fadb788e6c4e5a1c9f13` |
| `specs/040-azure-integration-services-connector/data-model.md` | `7d476d44458b00a566919e8ce9bbf437e7399aca9b330c1b5c3a8fc963d4717f` |
| `specs/040-azure-integration-services-connector/quickstart.md` | `b7feed46180c3b91957e49914661568e2f047162921c63e78edf3fe7cfcab5bc` |
| `specs/040-azure-integration-services-connector/contracts/azure-integration-services.openapi.yaml` (1.0.0) | `b3d28873ea3495871a5afd6c3438e7a6637d506d6a92750bcfec663a62cdc419` |
| `specs/040-azure-integration-services-connector/contracts/messaging-port.md` (1.0.0) | `5bfeb41691a9a94c909a83ac1c162b3cde2e9102f6b5b18de5fb205029ae805d` |
| `specs/040-azure-integration-services-connector/contracts/messaging-seed.schema.json` | `b46adc42928a7a2eb11dea5c82a4944b70f565bf31e9427d1723c1cd70a04299` |
| `specs/040-azure-integration-services-connector/contracts/messaging-answer-key.schema.json` | `af078434d94c0eeaa669faf332d72fea0f7c55bab416de83595c191d6863681d` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-01-rest-interfaces-no-sdk.md` | `14c6633987bf20535672c2bec44c80445a3306260c43cd6942c1b4842c9d7a43` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-02-held-aside-queue-for-malformed-messages.md` | `83fd8effb782000a41cd4836301d8153cadd855b97150cf86352094dbe7b6b04` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-03-enabled-workflow-list.md` | `cdc356f92038288284c2b6f464d432349c2496632beb688617d9da8a849a96e3` |
| `specs/040-azure-integration-services-connector/architecture/ADR-F040-04-messaging-service-identity.md` | `e54b35dc029637d96f42816db66af6dd33383d07acf5137b743c6c01224e2e19` |
| `specs/040-azure-integration-services-connector/connector-specification.md` (D11) | `4902ac44de61e0bfd40aa46b1c856b63a1d9e107aa3663139d3a95d3632681d8` |
| `specs/040-azure-integration-services-connector/mock-specification.md` (D15) | `4e18bd2dabb2a3948dd93859d44360d40e871e27e0ba8334e8f708674e37a787` |
| `specs/040-azure-integration-services-connector/threat-model.md` (D04) | `ed59e2da26f684695d1846ad7489b8c80daaecb34f5b41eafa4f15146599654b` |
| `specs/040-azure-integration-services-connector/ring-fencing-residency.md` (D14) | `050b5a8f2424409d329639e09c90523c90ed84a180bfd613dc40aed40b5107d5` |
| `specs/040-azure-integration-services-connector/nfr-verification-plan.md` (D05) | `69a69c2081ec18972c70dc4aea77c72750b8fff9b2bce554386f51bf0ac44e52` |
| `specs/040-azure-integration-services-connector/test-strategy.md` (D07) | `5eb0005bd3d5a6b4b577a890fbb572a9c05bca0db7f6c6b361957ff988a68510` |
| `specs/040-azure-integration-services-connector/cost-model.md` (D13) | `9fd40ef34afca9a4a4a39f47434bcba782ec1398de31f29a7121a251afb5baed` |
| `specs/040-azure-integration-services-connector/checklists/spec-changes.md` | `9af39761a1fedf5ae3fc2c22199e2f0e394421f47bb0613198a65f4bd7f8ccf8` |
| `docs/architecture/architecture.md` (§3 rows; section 15) | `ea76b73e31e24c9597282d6f5a7d6d067334eaa8011fd2b69e76eeba22ae2abe` |

D12 (privacy assessment) is not produced: the spec's flag "scores, ranks, profiles or records opinion about a person" is No; the record-exposure question is in D14.

## 2. Summary in five lines

- CON-22: six operations plus `health` and `capabilities`, as **its own** service identity (ADR-F040-04), over Service Bus REST and the Logic Apps trigger with no SDK. Nothing is kept between calls.
- **Fails closed**: SYS-020 has `data_classes: []`, so nothing is published, no workflow is started and no malformed message is moved. Only hub-wide General or Sensitive records may ever be named.
- Mock on loopback port 3448 with rules MSG-01 to MSG-12 and five fault modes. Seed: exactly 18 messages about six added hub-wide records, plus 2 fixtures; pack raised at merge.
- Two shared changes: a second client in the F-004 identity mock, and a rate limiter that needs no data classes.
- Limits are test-only. Sandbox is refused until region, permission, limits and a token source exist. Live is refused. Run cost in this build is zero.

## 3. Your feedback, point by point

| Point | Where it is answered |
|---|---|
| OI-04, OI-05 and the spec change | FR-009, FR-023, FR-025; data model §2, §6; G2 pack |
| B1 own identity | ADR-F040-04; MSG-01; T-ID-02, T-MCK-02 |
| B2 limiter without classes | `createRequestRateLimiter`; T-LIM-02 |
| B3 malformed while no class | ADR-F040-02; port "Malformed messages"; T-MAL-02 |
| B4 duplicates | Port "Duplicates and redeliveries"; T-DUP-02 to T-DUP-05 |
| B5 duplicate fixture, publish tests | Data model §9 "Seed load"; T-PUB-01, -02 |
| B6 part failure | Port "A failure part way through", "Retry rule"; T-REC-04, T-RET-01 |
| B7 held-aside listing | Port "Listing held-aside messages"; data model §4.1; T-HELD-02 |
| B8 seed | Data model §6 (MSB-01 to MSB-09); T-SEED-01 |
| B10 simulated address | Data model §8; threat S-05; T-MODE-03 |
| "Worth fixing" and defaults | Port, contract, data model §4.2, §9, test strategy, plan "Decisions and waivers". E09 and E12 are for the next review pass |

No point is disputed.

**Added while checking the revision** (not asked for): the duplicate lists apply to one source at a time; a valid body under a non-hub identifier counts as malformed; a part-failed receive counts towards the circuit breaker; the new pack items are routed and ordered so the generator's existing integrity rules still hold; architecture sequences S4 and S6 corrected.

## 4. Review and check results

- **Observed** (2026-12-08):
  - The four contracts: the OpenAPI file parses with 12 operations, resolving references and a data class on every field; both JSON schemas compile; the seed schema accepts the planned shapes. Run as a temporary test under `npm test` (5 passed), then removed. The port contract is a prose document and was not machine-parsed.
  - `check_gate.py --baseline`, `check_residency.py` (0 region problems; 12 other systems have no recorded location) and `check_graph_scopes.py` passed.
  - `check_gate.py --gate G2 --feature 040`: STALE for `spec.md` (expected; G2 pack).
  - `check_traceability.py` fails only because `tasks.md` does not exist yet.
- **Inferred**: every FR, NFR and SC maps to a component and a test or review (`plan.md` "Requirement-to-design map").
- **Not run**: contract lint (Spectral not installed); a second independent review; E06, E09, E12; build, lint, type check and the full test suite (no code changed).

## 5. Open items, with owners

| Item | Owner | Due |
|---|---|---|
| Re-approve the changed spec | Product owner | G2, before this gate |
| ADR-F040-01 to 04; DEC-F040-03, 06, 08, 11 | Architect; security lead | G3 |
| DEC-F040-07 seed rules; DEC-F040-13 (new records not loaded into the record store) | Product owner | G3 |
| E09, E12 independent reviews | Coordinator | Before G3 approval |
| P15: Azure integration services is radar `trial` | Architect | G3 |
| Catalogue entry `general` for SYS-020 (OI-04) | Compliance owner | Before anything is sent |
| OI-02 permission, OI-03 region, OI-06 limits; DEC-F040-09 vendor facts; DEC-F040-14 token source; OI-F040-07 mapping specification | As plan | Before sandbox |
| DEC-F040-10 contract lint | Tech lead | G5 |
| DEC-F040-01 pack version and seed review records | Product owner | At merge |
| F-004 contract change shows F-004's G3 as stale | A person | F-040's code gate |
| LIC-013 sandbox resources priced | Cost owner | Before they are created |
| REG-001, -002, -009, -010 applicability | Compliance owner | Open |

Waiting for human decision on G3.
