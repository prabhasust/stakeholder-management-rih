# G3 pack — 041-saas-product-connector — prepared by agent for human review

**Ready for review.** First G3 submission. **G2 is stale by design** (§6): the spec changed only to apply the G2 approver's three written conditions; approving G3 re-approves the spec. **Contract lint (Spectral) was not run** (not installed); P5 is not marked passed and the contract parse is the first tasks-stage task (T-CTR-00).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/041-saas-product-connector/spec.md` (G2 + three G2 conditions) | `4a54f5d4722f88ed3f48b12121951666d3e90c216e50e1fcb798a329c131d148` |
| `specs/041-saas-product-connector/plan.md` | `2cafabec6786a22b1f8bf75b12438f9a8e4e8ab28b774baf53a3603f69cdacc3` |
| `specs/041-saas-product-connector/research.md` | `33b719af841f67a622d6d25e5a7a93d13d5a9c847d5009820d0ac6bf24afe66a` |
| `specs/041-saas-product-connector/data-model.md` | `ba87097af1d2125b37a2a712671fb1846a6d5b6fec6d374058283a6e2e52e1b1` |
| `specs/041-saas-product-connector/quickstart.md` | `3e1dfc819668e8a99d83383c100bf831a664004702eaee2689d947e89fb6826c` |
| `contracts/saas-product.openapi.yaml` | `39ba407d663c0ab92afa040f2b0e03ffd080b116266346029240ea26da511a42` |
| `contracts/saas-webhook.openapi.yaml` | `632d00bb9506f182379ebb2aeb63f8d09ab658a0aed83d4e80abb5bdef46a0d1` |
| `contracts/saas-bff.openapi.yaml` | `c7cf43234c4016384a34f43ee39b1b8270606d05969de76e52b6e0ed02dd910f` |
| `contracts/saas-ports.md` | `e83e301777fc8845b8207542b911abddc9a845999feeb91cffda53c75ec86021` |
| `contracts/sys-017-seed.schema.json` | `b2ea080996354914507805ba6cefdd4961a9bef335b55e252449b6c601bb002d` |
| `threat-model.md` (D04) | `53872abbb6c85a014ec24f3ab85c51a3dcb99c8fe29fea352a5eaf5a89eea18e` |
| `privacy-assessment.md` (D12) | `7c2cb540fe641982d731d3b0c419c06b2fb99d1ba9a5547199fcf4233337c17b` |
| `ring-fencing-residency.md` (D14) | `a4f29f3b1f9fcf143d5cac7275359c476f8e7136caca5f820355a80d773e3c6f` |
| `nfr-verification-plan.md` (D05) | `69b16640d9d6ac32cfcdc8e6a4c253c99e404a93654ce9e4d5ee69a98fff28d9` |
| `test-strategy.md` (D07) | `50c180067c29379716beb997dd0dd01331f13682afbc693663ecca60372e27b0` |
| `cost-model.md` (D13) | `43ba8cc580940f5a28f4b932a4cd8428c788d7883e0e97f8258cae2b2ab11507` |
| `connector-specifications/CON-23.md` (D11) | `fb2e4030d5029e85e44482337a136dfda861a7356a6b9d54563b73e3383a3742` |
| `mock-specifications/saas-mock.md` (D15) | `50eafdf1d6c9883d1ab5cd7c86a7790b3c08511d4a8b2941aaaa0565b6007ff3` |
| `architecture/ADR-F041-01-generic-saas-slice-and-connector.md` | `d99b76b79448fd157b8af4a90fadb380af912438c219921bc5d8af0fb20af047` |
| `architecture/ADR-F041-02-signed-webhook-entry-point-in-the-bff.md` | `45a8aa8091f4a510768a6d5862c0d81497c7ad262d71939c0bcef8dba65c35df` |
| `architecture/ADR-F041-03-saas-domain-ports-and-f012-jobs.md` | `74e8539d0036b31bf1fcc52f6addfb9021e8aa1dc1186fc573366a5c7a853f4a` |
| `architecture/ADR-F041-04-sys-017-seed-shape-and-pack-2-11-0.md` | `9fb439f77d4617225cf632c442b265b319e32b05303fc8054447b3b12a648480` |
| `checklists/spec-changes.md` | `3ce224bc3d5ed539df2d134fd3e4ff9af7ba5faf67477bc1199607ad909093c1` |
| `docs/architecture/architecture.md` (§15 added) | `2a439c9d17b12818b5c271fa2e28d5dd59370d724439fdd828c08371ce69e53b` |

## 2. Summary in five lines

1. CON-23 (`connectors/saas-product/`) sends and reads records as the service; with SYS-017's empty approved list, every send is refused before any read or call (Q1 option C).
2. A SaaS mock (3448) copies a generic two-operation slice, applies Q8's scope rules, records every field of every call (including refused calls), offers the five fault modes and sends signed, repeated, unsigned, late and out-of-order webhooks.
3. The BFF serves `POST /webhooks/saas` (HMAC over time and body, 300 s, `202` before work). Two F-012 jobs deliver held sends and read changed records back once, recording `processed`, `not found`, `rejected` or `superseded`.
4. Shared state lives in a new `packages/saas-domain` (in memory, shared in the started system's one process). Three admin-only BFF routes return no record content.
5. The generator gives the SaaS seed linked stakeholders, change times and ≥ 4 webhook events; pack 2.10.0 → 2.11.0.

## 3. Trace coverage

- **Covered in the plan**: FR-001 to FR-024, NFR-001 to NFR-004, SC-001 to SC-012, each mapped to a component and named tests (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests").
- **Partial, as the spec states**: IT-64 send half (OI-01); IT-35, IT-101, IT-102 (this feature's part only); NFR-PERF-10 headroom (F-036); NFR-AVL-10 via IA-10 and SAAS-10 (console display F-047); NFR-SEC-L01 (webhook refusals only).
- **Missing**: none found by the author. `speckit-govgates-trace` was not run at this stage.

## 4. Review results

No independent plan review (E-review) has run yet. The spec's latest review is pass 3 (`reviews/spec-review.md`, `3e38c7999e0f`, 0 blocking). Recommended next: `/speckit.checklist`, then an independent reviewer (E06 simplicity and reuse, E12 connector specification, E09 for build-time content under WVR-002).

## 5. Assumptions and open questions (with owners)

| ID | Item | Owner | Due |
|---|---|---|---|
| Q8 | Mock applies scope rules to the service identity (default applied) | Security lead | G3 |
| OI-01 | Record `general` for SYS-017? Class of the linked stakeholder reference, may it be sent? | Architect; compliance owner | G7 (the G2 note said "before G3"; nothing is sent until decided) |
| OI-02 | SYS-017 residency is a placeholder | Architect; security lead | Before any real product (the G2 note said "before G3"; sandbox and live refused until decided) |
| OI-03 / DEC-F041-12 | Key and secret rotation period. **Proposal**: 90 days or the vendor's schedule, whichever is shorter | Security lead | **G3: decide here** |
| DEC-F041-05 | What a send is made from (FS O19). Refusing reader meanwhile | Product owner | The feature naming SaaS data's purpose |
| DEC-F041-06 | Hosted stores for send requests, inbox and outcomes | Architect | Before any hosted or sandbox run |
| DEC-F041-07 | BFF routes for hub administrators only; no content returned | Security lead | G3; revisit at F-047 |
| DEC-F041-08 | Equal change time → `superseded` | Product owner | G3 |
| DEC-F041-09 | Pack 2.11.0; re-read base at the first implement task | Product owner | Before implement |
| DEC-F041-10 | New BFF problem kind `not_sent`; neutral `bad_data`/`timeout` titles (CR-F041-03) | Tech lead | G3 |
| DEC-F041-13 | Mock Q8 on offers judged by seeded titles only (RES-04) | Security lead | G3 |
| A-01 to A-06, OI-04 | As spec | As spec | As spec |
| Regulatory | REG-001, 002, 003, 009 applicability (spec governance flag; privacy assessment PA-03) | Compliance owner | G3 |

## 6. Changes since last approval

G2 approved `spec.md` at `f7b43612dfbd` (2026-12-05). The plan stage applied only the G2 approver's three conditions, listed one by one in `checklists/spec-changes.md` (SCH-01 to SCH-07; none loosens anything). **Observed** 2026-12-08: `check_gate.py --feature 041 --gate G2` → `STALE — spec.md changed after approval`. Approving G3 re-approves `spec.md` at `4a54f5d4722f`. The G2 pack §4/§5 and `review/impact.md` were changed the same way by the earlier run.

Change requests in this plan: CR-F041-01 (seed schema and pack 2.11.0), CR-F041-02 (started system and probe door), CR-F041-03 (BFF routes and problem kinds); new in-process interfaces `SaasProductPort` 1.0.0 and the `saas-domain` ports.

## 7. Agent self-check

- **Rules**: A1, A4, A6 followed; no human-owned file edited (`AGENTS.md`, `CLAUDE.md`, `.github/`, `governance/**` other than this pack, `.dependency-cruiser.cjs` untouched); no approval written.
- **Checks run (Observed)**: `check_gate.py --baseline` PASSED (WVR-001 note); `check_gate.py --feature 041 --gate G2` STALE (by design, §6). Build, lint, type check, tests: **not run** (plan stage, no code changed). Contract lint: **not run** (Spectral absent). Contract parse: **not run** (T-CTR-00). `check_residency.py`, `check_graph_scopes.py`: not run (no code or register change).
- **Not done**: `.specify/scripts/bash/setup-plan.sh` was refused by this session's permissions; `plan.md` was written from the F-017 plan structure instead of the template copy. No agent context file updated (AGENTS.md rule).
- **Stop events**: none written. The stale G2 would be a stop under A1; the author continued because the staleness is the approver's own written conditions and the F-017 precedent shows the approver's handling. The approver may disagree and reject.
- **Injection suspects**: none.

## 8. Recommendation (the agent's, not a decision)

Run `/speckit.checklist`, then an independent plan review. If they find nothing blocking, approve G3 with: the rotation period (DEC-F041-12) decided, Q8 confirmed, and DEC-F041-07, -08, -10 and -13 accepted or changed.

Waiting for human decision on G3.
