# G3 pack — 034-administration — prepared by agent for human review

**Needs input.** Plan feedback 1 is applied. One thing it asked for could not be done: **the contract lint has not run** (§4). Built from F15 2.0.0. The agent prepared this pack and does not approve it.

**For:** the product owner, the architect, the tech lead, the security lead and the compliance owner. Each person's items are listed in §5.

## 1. What you are approving

SHA-256 hashes, taken by **Observed** `check_gate.py --hash` after the last edit.

| File | SHA-256 |
|---|---|
| `specs/034-administration/plan.md` | `ceb6d5ddbe744357ef091a2f4ce5df461f46b4c7d86cb4a7e6c99420fadc4ee1` |
| `specs/034-administration/research.md` | `4c02cfcb965f482e7264538f386d2787e0992ddccfc40092229d2611051ffc20` |
| `specs/034-administration/data-model.md` | `b157d6b40dd63d569b06cfa9c6df05a134047f24ad65c6eb3047f5dadca66f4d` |
| `specs/034-administration/quickstart.md` | `d64b0cd8e309abaf10e30adf3a469d84063e9df7524a50b9a7d7bd3102f4cb26` |
| `specs/034-administration/contracts/admin-bff.openapi.yaml` (1.0.0) | `efc15ffa53f9fdee815618a4c6025aeb83ce3c526a78dc94dec8092d14432e75` |
| `specs/034-administration/contracts/setting-definition.schema.json` | `3553ad24c4a2ddc4b64368dc2ae4df0a3a346abf0a53cd378e12b750c4c84e66` |
| `specs/034-administration/contracts/admin-answer-key.schema.json` | `fe017ae009fa13c3568fde9d0cb7117823e549e00c72d85eb7b85d677a6b05b8` |
| `specs/034-administration/contracts/admin-area-ui.md` | `de430796fbc718b80f335f1bfca57f70eaae3aa13aa718e7a2023db4d5999ebf` |
| `specs/034-administration/contracts/cross-feature-deltas.md` | `3b6322fd5d98cf505d96528117c61a121fb2bba1d852d380e9e325557005a58a` |
| `specs/034-administration/architecture/ADR-F034-01-reference-lists-through-f014-doors.md` | `e519bf39c3fc6736c7d0aab21ca388ac35bb107a44906000b5bcda56b8ab92a1` |
| `specs/034-administration/architecture/ADR-F034-02-interaction-types-and-rating-values.md` | `d965e2ac2dc96413241d56bdb6a757712185e297b10faaeb363d145f0859bdc9` |
| `specs/034-administration/architecture/ADR-F034-03-settings-catalogue-and-door.md` | `de2074cb6113b7dad897e6ea4e7721ae7b79bc8df3d455855cfc3938acc103fa` |
| `specs/034-administration/architecture/ADR-F034-04-usage-marks-and-whole-hub-totals.md` | `1d5ee9ee7d29d01dcf6b2b81a28e4f7826cbba1d223eaf3b6c7b9d42efee9020` |
| `specs/034-administration/architecture/ADR-F034-05-change-log-values-and-admin-action.md` | `9c644e153728b9f468324363b168fac557c8d2b7e8ee6c300e6122d630cd9d6c` |
| `specs/034-administration/architecture/ADR-F034-06-manual-measure-results.md` | `139af5430f561d3f642a2f00373b15b26c61b589823ebd78a18041078a9bb4e7` |
| `specs/034-administration/architecture/ADR-F034-07-access-report-page.md` | `f8c56c340529a63d37f51d3cdcc89fccf904e15368e961ea08de3708ec071450` |
| `specs/034-administration/architecture/change-requests.md` (CR-01..CR-15) | `b44676fd6cb39fc600161c8fa3a0442651a57a4fb427154700943e0653c484b0` |
| `specs/034-administration/review/G02-FR-008-vs-F014-FR-017.md` | `1079c8e8ac99aacb4413717b951249eb6a38d401445ae0a1b2c487cc635de513` |
| `specs/034-administration/connector-and-mock-changes.md` (D11 deltas) | `4c424f903b93b566d55da0b537aea45aea138efcb35ca4d9ea8d98f4442416b4` |
| `specs/034-administration/threat-model.md` (D04) | `4cbc24c98eb9af6dc36ec9fa1839409efa5dc4564b09d4066b23eed19ab59fa0` |
| `specs/034-administration/privacy-assessment.md` (D12) | `60666177e63f20865b55edb2924eba69f1bf84531b57bf1c72ecccd3e1c3e2dc` |
| `specs/034-administration/ring-fencing-residency.md` (D14) | `41830c490cfe51d9f7b453b8ca9344c47db701d15995551aaaf46a83eb34af9e` |
| `specs/034-administration/nfr-verification-plan.md` (D05) | `b5a1905f51d924d8f5e92b900e6c7a9838891cc30423477ab8c7d9c31783d33b` |
| `specs/034-administration/test-strategy.md` (D07) | `43eb65e5a940946fcfb2ff5b8c98dff7568a793c53a9eac2f0ba1ab1a28cc12c` |
| `specs/034-administration/cost-model.md` (D13) | `857a5cbf896f72d8174b60ae228a1070eb9f05effe73f51e36801c60ae760c01` |
| `specs/034-administration/checklists/spec-changes.md` | `d787104e235625bbd99b23ede3b8effac6db5f4029b918066b2df8f24c46dbe3` |
| `specs/034-administration/checklists/open-items.md` | `477a2417f9a7653dbfe5d9f4a34196e173803632436e00615ecd98596aa0662a` |
| `docs/architecture/architecture.md` (D10; §1, §3, §15) | `311ff660f30890860096a3476e9383e6f0954252c2a6064466b59ae6367be84b` |
| `specs/034-administration/spec.md` (**unchanged**, matches G2) | `b3e4a85065f038092e570a19eb6c4e8ee7efa27f85f60cc331bbea219109ef48` |

## 2. Summary in five lines

1. An Administration area with reference lists, settings, the weekly usage report and the six success measures, plus an access-report page. Only the hub administrator can change anything; only the compliance reviewer sees the access report.
2. It reuses merged parts and adds one contract, `admin-bff.openapi.yaml` (6 operations). No new connector, service, package, region or permission.
3. As plan feedback 1 decided: CR-03 accepted; retired values for the administrator only (G02 option B); the AI switch read only; no new access for the repair group; usage marks create-only.
4. Usage and measure figures are whole-hub counts by the service identity. No record, id, name or split is returned.
5. Fifteen change requests on merged features (CR-01..CR-15). CR-13 changes who may read retired values on F-014's door, so F-014's code owner reviews it.

## 3. Trace coverage and what is not met

**Inferred** from the plan's "Requirement-to-design map" and `test-strategy.md`. The trace skill was not run.

Every FR maps to a design element and a test. These parts are **not met** and not claimed:

| Not met | Why | Carrier |
|---|---|---|
| Spec edge case: access settings unreadable, lists and settings still open to read | It would widen an access rule. Every admin door refuses, the repair group included | A change request on F-006, if wanted |
| FR-009 for `ai.enabled` | Shown, not changed, here; F-019 has no screen to link to | DEC-F034-15 |
| Renamed or retired values on assessments (FR-003, FR-005) | No door or screen returns assessments | F-025 |
| The same on topics, and on a product interaction screen | None exists; types and sentiment show on F-013's simulated-mode record page only | F-016 |
| The same on issue category (added after approval, at the tasks stage, G3 note item 6) | Shows on F-013's simulated-mode record page only; there is no product issue screen | F-022 |
| Story 9 scenario 4, F-006 log entry | F-008's door queues `access.denied` and writes no log entry | A change request on F-008, if wanted |
| FR-024 for the Use target | Held at 100% until you set a lower value in writing | Product owner |
| SC-008 (95% speed run) | WVR-PERF-01, an owner decision of 7 Dec 2026, record pending | End-to-end pass |
| Retention of usage marks and manual results | Not decided; no test until it is (L-34-02) | Compliance owner |

## 4. Review results

- **Independent plan review** (`reviews/plan-review.md`): 11 blocking findings (B1..B11) and a list of smaller ones. With `review/plan-feedback-1.md`, each is applied in this version. **No second review has run** on the revised files.
- **Reviewer notes** (where the plan differs from the feedback's wording; also in `plan.md`):
  - B4: there is no F-019 screen to link to. The card says so and links once a feature registers the `ai-controls` section.
  - Access report: the browser checks dates and order; it does not hold the retention years, so that refusal is mapped from F-008's title.
  - Found while applying: F-014's change set takes 10 writes and the body limit is 4,000 characters, so reorder needs both raised (CR-06).
- **Contract lint: not run.** The CI command (`npx --yes @stoplight/spectral-cli@6.17.1`) needed an approval the session could not get. The ruleset's own rules were checked by reading the contract (**Inferred**). That found one rule the contract broke (no `security` on each operation), now fixed. The built-in `spectral:oas` rules were not checked.
- **Contract parse: not re-run** on the revised files (no `node_modules`; ad-hoc scripts need approval). The two JSON schemas were checked by reading only.
- **Gate check: Observed** `--gate G2`: GATE CHECK PASSED. WVR-001 is in force.
- **Residency and Graph scope checks: Observed**, both passed (residency: 12 systems with no recorded location, none added by F-034).
- **Known red test** (**Observed** in the earlier plan session, not re-run): `tests/contract/served-contracts.test.ts` TS-06, until the first implement task lists the new contract (DEC-F034-23).

## 5. Open items

Options and recommendations: `specs/034-administration/checklists/open-items.md`.

| ID | Item | Owner | When |
|---|---|---|---|
| DEC-F034-20 | Run the contract lint | Tech lead | Before approving G3 |
| DEC-F034-07 | How long usage marks and manual results are kept | Compliance owner | Before any sandbox run |
| R-34-01, R-34-02 | Small whole-hub counts; "N of M" in a very small pilot | Compliance owner | G3 |
| DEC-F034-14 | Which feature carries the AI spend cap | Product owner; cost owner | Next replanning |
| DEC-F034-15 | Which feature builds the AI controls screens | Product owner | Next replanning |
| DEC-F034-16 | Record WVR-PERF-01 | Product owner | By G5 |
| DEC-F034-23 | Clear the TS-06 red test | Tech lead | First implement task |
| ADR-F034-01, -03..-07; CR-01, -02, -04..-12, -14, -15; DEC-F034-01, -18, -19 | Proposed; approving G3 confirms them | As in the plan | G3 |
| Cost | Quantity of coding-agent use (LIC-012) | Cost owner | G3 |
| **Assumption** | Confirmations are counted by the last change to a confirmed item (DEC-F034-06, accepted) | Product owner | F-018 |

## 6. Changes since last approval

- **`spec.md`:** unchanged since G2.
- **Since the first G3 pack:** plan feedback 1 (see `review/impact.md`). New: CR-13, CR-14, CR-15; `checklists/open-items.md`; architecture sequences S9 and S10.

## 7. Agent self-check

- **Role:** applying feedback (`prompts/apply-feedback.md`), then the plan list of `prompts/author-self-check.md`.
- **Files not edited:** no human-owned file, no code, not `spec.md`, not the independent review.
- **Data:** synthetic only. No tenant, live connector or deploy.
- **Delegations:** none.
- **Commits:** none.
- **INJECTION-SUSPECT:** none.

## 8. Recommendation

**The agent's recommendation, not a decision:** run the contract lint and a second plan review. If both are clean, approve G3 with DEC-F034-07 recorded as an open condition, and have the compliance owner answer R-34-01 and R-34-02.

Waiting for human decision on G3.

- **Contract lint (coordinator, 8 Dec 2026, 08:10, Observed):** `npx --yes @stoplight/spectral-cli@6.17.1 lint specs/034-administration/contracts/admin-bff.openapi.yaml --ruleset .spectral.yaml`: 0 errors, 7 warnings (info-contact once, operation-tags six times), exit code 0. Passes as CI runs it. DEC-F034-20 is closed.
