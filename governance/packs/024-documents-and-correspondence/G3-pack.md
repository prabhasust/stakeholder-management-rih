# G3 pack — 024-documents-and-correspondence — prepared by agent for human review

**Ready for review**

Stage: plan. Role B04. Branch `sdd/F-024`. Date 2026-12-10. Prepared under WVR-002 (agent-written pack text). Gate
owner under DLG-001: the coordinator delegate for F-024.

## 1. What you are approving (files and their hashes)

SHA-256 from `check_gate.py --hash` (**Observed**, this session).

| File | SHA-256 |
|---|---|
| `specs/024-documents-and-correspondence/plan.md` | `fec10b2957be3917bf2e458515f5626868d94429edf5a228cb8dffc9f9cd0018` |
| `specs/024-documents-and-correspondence/research.md` | `977b2e71b31d12d5ed7bc9d904056465da63ccfdff436e466a359f1fbcde09cd` |
| `specs/024-documents-and-correspondence/data-model.md` | `c3719db9e32fa5d1a9e7aec210bc845bf4f24b1a3c7de953fa1ed26d131e7a96` |
| `specs/024-documents-and-correspondence/quickstart.md` | `97c7249698e57d77723c532e6a5ab7a04d2282d76396d9a8ecdb57095af66fe1` |
| `specs/024-documents-and-correspondence/spec.md` (SCH-01 to SCH-03) | `db7bce26723db414e9ae1a6a5bbf668ea5c447b1d6ffa6ffbc02634b4597bc51` |
| `contracts/document-bff.openapi.yaml` | `7559e743b155d154a74c80e268f397e3318b9650b06639158da18c7b32984e1a` |
| `contracts/document-settings.schema.json` | `021816cfa049c259802dace2c7bd0010c22954bb870e081f1017ca44d79ab60d` |
| `contracts/document-answer-key.schema.json` | `652dd9174ed777b51b1aaa49603d5e7159f54f84f7b82d1f2efcd8b32f746e36` |
| `contracts/document-screens-ui.md` | `fc7e12f9755091139ff60fae6b16f8d0cac6056fcb104076c399884fcfc37e18` |
| `threat-model.md` (D04) | `3f095c0af6bed54a0933db134874a09884c06199428999fe03718f6a5bbbaccd` |
| `nfr-verification-plan.md` (D05) | `f61ba0fd3e6986b50e3612851584f5f62e90c4e653c5f61fbb53b81651a338b2` |
| `test-strategy.md` (D07) | `27c6c0abf65360f13172f33f1b490d22811913c0a14ce050d1ff9b41939f0c09` |
| `connector-impact.md` (D11) | `c69d1b1d8d5b7c1c73325d802b1db601385bf2e77d3d0bd8d1cdbeacdc05e82b` |
| `privacy-assessment.md` (D12) | `d238ba614a8ec8569828972d9f34db2b9ce2c3ec764749d614fe28b2e737c908` |
| `cost-model.md` (D13) | `0e207a471d5c2d94d22c5d683e86a21231faa77211b44384f29546ed8b7fdaca` |
| `ring-fencing-residency.md` (D14) | `7675931ae19c7fb37abe62a696766c1670104bd5b4e31a39e81f931c6689b945` |
| `docs/architecture/architecture.md` (§20 proposed) | `a012ecf270b9c16cd89c3e63d771b94fb04773226b536ff8c7fb04e158dedc9a` |
| `architecture/ADR-F024-01` … `-07` (D03) | `5ade41d288b5`, `8a8cbd4fc1b9`, `7805781c6a6e`, `5e34c52e8ac5`, `954724d522e5`, `b0d73203357b`, `247512553aeb` |
| `architecture/CR-F024-01` … `-06` | `d4542cadddd7`, `4fd90c4b2ce3`, `3ccb09d5dcd6`, `127775ca26d0`, `b0cfedd9400e`, `87ff1a73bae3` |
| `checklists/requirements.md`, `spec-changes.md`, `open-items.md` | `de8526f6a004`, `93b85727f986`, `fbb57a01f604` |

Code read while planning (merged base, **Observed**; 12 characters): `connectors/document-store/port.ts` `8d314fc55416`;
`document-store-connector.ts` `a1239fd3e6a1`; `packages/security-domain/src/ports/audit-labels-port.ts`
`eae32ef49e50`; `connectors/record-store/mapping.ts` `ef78c007e33c`; `port.ts` `8109770adc8b`;
`packages/canonical-model/schemas/document.schema.json` `fae1a2c72646`; `mocks/record-store/scope-change.ts`
`e0a0cdc42868`; `packages/access-model/role-rights.ts` `d4737e6b37ed`; `kind-classes.ts` `544c1789d39b`;
`services/bff/src/capture/store-attachment.ts` `7a6d73e8bff7`; `interactions/source-view.ts` `d0f2dac34202`;
`apps/web/src/shared/records/QuickLinkRow.tsx` `1276ce6dbe96`; `record-page-slots.ts` `0434627be1d3`;
`packages/design-tokens/tokens.ts` `3312fc35cf8e`; `data/synthetic/config/pack.json` `f94ceb429b18`; `package.json`
`8403109c3e00`.

## 2. Summary in five lines

1. 15 document doors (5 read, 10 write) in the backend-for-frontend over F-006, as the signed-in user; no new package, service, scope or licence.
2. Upload stores the file once through F-007 in the parent's folder, with both labels applied in F-007's store step. A UUID v5 upload id makes a retry safe. There is no queue (Q6, decided).
3. Seven new Document columns, a record-link table, a history table and a topics association (CR-F024-01). Person links carry a role, and one rule covers them (SCH-01).
4. A Documents tab on five record pages and a document page at `/documents/{driveId}/{itemId}`, F-019's existing address. Open and Download go through the hub. Edit in Microsoft 365 is a navigation, not a direct call.
5. Six change requests on merged features. One of them, CR-F024-02 A, fixes a gap found here: the cascade picks documents by person link.

## 3. Trace coverage

- FR-001 to FR-030, NFR-001 to NFR-003 and SC-001 to SC-012 each map to a plan component and a test (TS-01 to TS-34). See plan.md "Requirement-to-design map" (**Observed**, by reading).
- `check_traceability.py --feature 024` FAILED (**Observed**). The only reason is that `tasks.md` does not exist yet, so the tool reports that no requirement has a task. That is expected before the tasks stage and is not a plan gap.

## 4. Review results

- No E-review has run on the plan yet (`not run`). I recommend the independent reviewer runs E02, E04, E06 and E09 before approval.
- Critical or High findings: none known.
- Threat model residual risks are passed to the security lead:
  - sandbox evidence (OI-F024-03, OI-F024-04);
  - orphan file (OI-F024-06);
  - address after a cross-scope move (OI-F024-07);
  - no malware scanning (DEC-F024-07).

## 5. Assumptions and open questions (owners)

Full options and recommendations are in `checklists/open-items.md`.

- **For G3:** DEC-F024-01 to -10, -12, -13 and -14.
  - Owners are the architect, the product owner and the security lead.
  - DEC-F024-11 is already decided under WVR-PERF-01.
- **Before later gates:**
  - OI-F024-01 (D14): compliance owner and security lead, before G7.
  - OI-F024-02 (privacy classes, profiling): compliance owner, before G5.
  - OI-F024-03 and OI-F024-04 (sandbox): architect, with a person running the checks.
  - OI-F024-05 (E09): reviewer.
  - OI-F024-06 and -07: F-033 and F-049.
  - OI-F024-08 (IT-122): product owner.
  - OI-F024-09 (glossary): glossary owner.
  - OI-F024-10 (P-01): product owner.
  - OI-F024-11 (`depends_on` F-007): product owner, at replanning.
- **IT-122 note:** the baseline still says "queued" until the product owner raises, and the baseline owner accepts, the change request for Q6 (no queue).

## 6. Changes since last approval

- `spec.md` changed from the G2-approved text `45fc96181b30…` to `db7bce26723d…`, through SCH-01 to SCH-03 (`checklists/spec-changes.md`).
  - Each change is one the G2 record's "Carried to the plan" note asked for. None changes scope.
- **`check_gate.py --gate G2` now reports G2 STALE for `spec.md`** (**Observed**). It passed at the start of this stage.
  - Approving G3 re-approves the spec as changed (DEC-F024-14). Or the approver can re-approve G2 separately.
- `docs/architecture/architecture.md` gains §20 (proposed). Its previous hash was `20a67d51a043`.

## 7. Agent self-check

- No human-owned file was edited.
- The agent-context update step was **skipped**, because `AGENTS.md` and `CLAUDE.md` are human-owned.
- Synthetic data only. No secret. No connector set to live. No web access.
- Checks run (**Observed**):

| Check | Result |
|---|---|
| `check_gate.py --gate G2` | PASSED at stage start; now STALE (spec change, section 6) |
| `check_residency.py` | PASSED: 0 region problems. 12 warnings about catalogue systems with no recorded location; none of them is new from F-024 |
| `check_graph_scopes.py` | PASSED: 0 problems |
| `check_traceability.py --feature 024` | FAILED: `tasks.md` is missing (expected before tasks) |
| Parse of the contract YAML and JSON | **not run**: the command needed an approval this session did not have. It moves to TS-01, the first task |
| build, test, lint, type check, scan | not run (plan stage; no code changed) |

- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (agent's recommendation, not a decision)

1. Run `/speckit.checklist` and an independent E-review.
2. Then **approve G3**, which re-approves the spec with SCH-01 to SCH-03.
3. Decide DEC-F024-01 to -10, -12, -13 and -14 as recommended in `open-items.md`.

Waiting for human decision on G3.
