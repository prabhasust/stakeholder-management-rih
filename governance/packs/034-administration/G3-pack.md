# G3 pack — 034-administration — prepared by agent for human review

**Ready for review.** Built from F15 2.0.0. The agent prepared this pack and does not approve it.

**For:** the product owner, the architect, the tech lead, the security lead and the compliance owner. Each person's items are listed in §5.

## 1. What you are approving

These are the SHA-256 hashes of the files, taken by **Observed** `check_gate.py --hash` after the last edit in this session.

| File | SHA-256 |
|---|---|
| `specs/034-administration/plan.md` | `dc97a2bac3c973d80d29a49827e4670849505d677fc627cdde04a21d97efdf5b` |
| `specs/034-administration/research.md` | `983e886f2fd647211443915db34732fa1f7def8098dfde0a8623c33c0b26b889` |
| `specs/034-administration/data-model.md` | `8bc57d1366acfe38ec71bfb7f6b7f0f82e58cc2efbedc4503237705cab5cf156` |
| `specs/034-administration/quickstart.md` | `dfbf67498b39bfaeb43997db1bbf988c75ae36fca5172f569491d75e136aad64` |
| `specs/034-administration/contracts/admin-bff.openapi.yaml` (1.0.0) | `15586c0f88bce3ffd8c9186c0c9a10df3ed1b58af7dd7f60677ab8cc331d08c7` |
| `specs/034-administration/contracts/setting-definition.schema.json` | `cb8200e4db6b55922ccace21d66c2cd3d5e52c87b2bc58cbd5e53b8e68bcadf7` |
| `specs/034-administration/contracts/admin-answer-key.schema.json` | `3a74404e6d3d1458b397bbc304eb8af320a3b50240fba1614fa50d95b5f68cd4` |
| `specs/034-administration/contracts/admin-area-ui.md` | `c7fcda0702df0985e4e6223855460d3989e42d46a2c9f933bcd7e1c027668782` |
| `specs/034-administration/contracts/cross-feature-deltas.md` | `0a5df57ef9a4082fea1f052a2c9e9bdc5d0de37cc8d785c81249352560bcb219` |
| `specs/034-administration/architecture/ADR-F034-01-reference-lists-through-f014-doors.md` | `b3de17e959cb4c4f20a4d4637b064fa994c7a4102b38e1914e00e7fc4ea4400a` |
| `specs/034-administration/architecture/ADR-F034-02-interaction-types-and-rating-values.md` | `a71038aac76e6952c24f558b8e29f5d79515ead54ecefb4c88f21c479c28aca7` |
| `specs/034-administration/architecture/ADR-F034-03-settings-catalogue-and-door.md` | `41bab8d3d0eeb4d1d25b0415512ce2216eff7fef9ed45e517cf10d677fce84c5` |
| `specs/034-administration/architecture/ADR-F034-04-usage-marks-and-whole-hub-totals.md` | `5ebfe4fb1b4f36823ce4e68f2c1703e1a2b85881aaf52bf438e7ed4d9f2196fa` |
| `specs/034-administration/architecture/ADR-F034-05-change-log-values-and-admin-action.md` | `66e0bd0118b225a069fe89f4bc2b572106dab4d9ac974cdc9f7dc0406419cbb0` |
| `specs/034-administration/architecture/ADR-F034-06-manual-measure-results.md` | `139af5430f561d3f642a2f00373b15b26c61b589823ebd78a18041078a9bb4e7` |
| `specs/034-administration/architecture/ADR-F034-07-access-report-page.md` | `d6cceceac372649dd85a3ed2134ed85b3d2aad16941dd0192055de7a96a7608d` |
| `specs/034-administration/architecture/change-requests.md` (CR-01..CR-12) | `cb7816bcfe651db358d68021ce8a38bffa1f4d3e419dd7d14b2f4271636e5255` |
| `specs/034-administration/review/G02-FR-008-vs-F014-FR-017.md` | `dddf9f5a58fc28009465ad02fd150cb13da77c2c68a20ddb12259d1d53ac253a` |
| `specs/034-administration/connector-and-mock-changes.md` (D11 deltas) | `e5d2d67aba4116232f422e8ed71a2b493a8110d89ed69a616e58833fc8761bd2` |
| `specs/034-administration/threat-model.md` (D04) | `1956f74466aa16c5c2a6857cc8bc751b89d2e9bdf562064a4e9b7d99637aeaa6` |
| `specs/034-administration/privacy-assessment.md` (D12) | `a5facab1d709afeea39feb40cdb12bd44fcad686cb27fb48b8728afab51fdeae` |
| `specs/034-administration/ring-fencing-residency.md` (D14) | `4806281713c21ed0eb728ed41cbc6608417ff2a0db9cc4ec5cf1aec967e915ed` |
| `specs/034-administration/nfr-verification-plan.md` (D05) | `6379fbc34df74eaa293dcc15200c5934981f339eb2bad5fec285a161f899eedd` |
| `specs/034-administration/test-strategy.md` (D07) | `fa7dc9e8ea15653a040ff5aee18a4cabe5cd5bde70ab87321c6519b54a7192f9` |
| `specs/034-administration/cost-model.md` (D13) | `c9ac43902d94bbc2dde2ee1d15d59afc2d447d2ffbc4baed1f7897a2e9764a1e` |
| `specs/034-administration/checklists/spec-changes.md` | `94f33097578094b4488db284ed3539377e67293f35b161a19ea898faf5076a03` |
| `docs/architecture/architecture.md` (D10; §1, §3, new §15) | `2f717e0ae176f3de265ac800211912c173119b1a82dccc8ae67881083ce9510b` |
| `specs/034-administration/spec.md` (**unchanged**, matches G2) | `b3e4a85065f038092e570a19eb6c4e8ee7efa27f85f60cc331bbea219109ef48` |

## 2. Summary in five lines

1. The plan builds an Administration area with five parts: reference lists, settings, the weekly usage report, the six success measures, and an access-report page. Only the hub administrator can change anything. Only the compliance reviewer can see the access report.
2. It reuses the parts that are already merged: F-014's reference-value doors, F-006's access decision and change log, CON-08's `countRecords`, F-008's access report, and F-010's navigation. It adds one new contract, `admin-bff.openapi.yaml` (6 operations), and no new connector, service, package or region.
3. Interaction types and rating values move into code-keyed tables (CR-03), so no business record is rewritten. The change log gains old and new values. `admin.action` is emitted (CR-02, CR-05).
4. The usage and measure figures are whole-hub `$count` totals read with the service identity. They return no record, id, name or split. The weekly usage mark holds the week and two flags only.
5. Twelve change requests to merged features are listed (CR-01..CR-12). One conflict between approved sources is raised and not chosen (G02: FR-008 against F-014 FR-017).

## 3. Trace coverage

**Inferred** from the plan's "Requirement-to-design map" and `test-strategy.md`. The trace skill was not run in this session.
- **Covered:** every FR in `spec.md` maps to a plan section and at least one test ID (T-ACTR..T-AREP).
- **Not met: FR-008's last sentence.** Interim option A of the G02 report applies (DEC-F034-11).
- **Not claimed: SC-008 (speed at the 95th percentile).** It waits for the end-to-end pass under WVR-PERF-01, which is drafted but not recorded (DEC-F034-16).
- **Named gap: L-34-02 (usage-mark retention).** There is no test until DEC-F034-07 sets a retention period.

## 4. Review results

- **Independent review (E-review):** not run. No reviewer subagent was used.
- **Contract parse: Observed, passed.** A temporary Vitest check, now deleted, confirmed that `admin-bff.openapi.yaml` parses, every `$ref` resolves across its 6 operations, and every property carries `x-data-class`. It found one missing `x-data-class`, which was fixed. Both JSON schemas compile with Ajv.
- **Spectral lint:** not run, because it is not installed (DEC-F034-20).
- **Known red test: Observed.** `tests/contract/served-contracts.test.ts` TS-06 fails because the new contract is not yet listed. The first implement task fixes it (DEC-F034-23).
- **Gate check: Observed.** `check_gate.py --feature 034 --gate G2` reported GATE CHECK PASSED. WVR-001, the single-approver waiver, is in force.
- **Critical or High findings:** none. No independent review was run to produce any.

## 5. Assumptions and open questions

| ID | Item | Owner | When |
|---|---|---|---|
| DEC-F034-11 | G02: FR-008 against F-014 FR-017. Choose option A, B or C | Product owner; architect | By G4 |
| DEC-F034-07 | How long weekly usage marks and manual results are kept | Compliance owner | Before any sandbox run |
| DEC-F034-14 | Which feature carries the AI spend cap (NFR-AI-09). F-034's spec does not include it | Product owner; cost owner | Next replanning |
| DEC-F034-15 | Which feature carries the AI field-modes screen. F-019 and F-034 each name the other | Product owner | Next replanning |
| DEC-F034-16 | Record the WVR-PERF-01 waiver in `governance/decisions/` | Product owner | By G5 |
| DEC-F034-20 | Run Spectral on the contract | Tech lead | By G5 |
| DEC-F034-23 | Clear the TS-06 red test in the first implement task | Tech lead | First implement task |
| R-34-01, R-34-02 | Accept or refuse the residual risks: small whole-hub counts, and "N of M" in a very small pilot | Compliance owner | G3 |
| DEC-F034-04..06, 08..10, 12, 13, 17..19, 21, 22 | Proposed decisions (see the plan's "Decisions and waivers") | As listed in the plan | G3 |
| Cost | The quantity of coding-agent use for the build (LIC-012) | Cost owner | G3 |
| **Assumption** | Confirmations are counted by the last change to a confirmed item (DEC-F034-06) | Product owner | G3 |

## 6. Changes since last approval

- **`spec.md`:** unchanged since G2 (hash matches).
- **`docs/architecture/architecture.md`:** a new F-034 paragraph in §1, four new rows in §3, and a new §15 "F-034 Administration" with sequences S1..S8. The pre-change hash was `771d4b5c764b`.

## 7. Agent self-check

- **Role:** B04, following A1, A4 and A6. The `prompts/author-self-check.md` plan list was run, and its findings were fixed in the plan, threat model and test strategy.
- **`setup-plan.sh`:** refused by permissions, so `plan.md` was written by hand from the template.
- **Files not edited:** no human-owned file. `AGENTS.md` and `CLAUDE.md` were not touched, and the agent context update step was skipped, as AGENTS.md requires.
- **Temporary test:** the parse check file was deleted after its run and was never committed.
- **Data:** synthetic only. No real names, tenant or live connector.
- **Delegations:** 4 Explore agents, for read-only fact finding. Their findings were checked by reading the files.
- **Stop events:** none.
- **INJECTION-SUSPECT:** none. MCP and tool notices were treated as data.

## 8. Recommendation

**The agent's recommendation, not a decision:** approve G3 with DEC-F034-11 and DEC-F034-07 recorded as open conditions, and have the compliance owner answer R-34-01 and R-34-02.

Recommend running `/speckit.checklist` next.

Waiting for human decision on G3.
