# E12 integration and connector review: F-022 plan gate
Blocking findings: 1

Reviewer: E12 2.7.0, run read-only by a reviewer agent the coordinator arranged (plan feedback 1 asked for E12 at the next review pass). Branch `sdd/F-022` at `1a1b9a5`. **Observed** means read; **Inferred** means reasoned. Nothing was run. Hashes are taken from `plan.md` and the G3 pack. The coordinator re-read `contracts/record-store-delta.md` §2, the contracts folder and `connectors/record-store/vendor-errors.ts:20-26`, and they say what is quoted below. `F22/` = `specs/022-issues-positions-and-message/`.

## Blocking
**B1 | High | The three new store actions have no contract file.**
- **Where:** `F22/contracts/record-store-delta.md:20-45` (§2 is only a port-level table); `F22/architecture/change-requests.md:11-12`. CR-F022-02 changes the store contract for enums and fields only, and CR-F022-03 names only `port.ts`, `record-store-connector.ts` and `SPEC.md`.
- **What is wrong (Observed):** `srih_PositionOpenVersionState`, `srih_DiscardOpenDraft` and `srih_ChangePositionState` are new HTTP interfaces that the hub calls and the records mock serves. No OpenAPI file defines any of these:
  - parameters, `If-Match`, the request body or the reply;
  - the status code for each refusal, or the 503 when the log entry cannot be written;
  - `x-data-class` on each field (`comment` is sensitive).

  F-006 wrote its bound action as an OpenAPI overlay before code (`specs/006-access-model/contracts/record-store-access.openapi.yaml:97-151`), and CON-08 and the mock both load those files.
- **Why it matters:** this breaks API-01, API-02, API-03, API-09, IA-03, P5, CF-13 and CF-19 (E12 checks 4, 6 and 11). T-CON-01 has no contract to test against. Hazards (code Observed, effect Inferred):
  - `vendor-errors.ts:23-25` maps any status outside 400/401/403/404/412/429 to `unavailable`, which `failure.ts:19` marks retryable, so a 409 refusal would be retried;
  - `vendor-errors.ts:49-56` reads the third part of `SRIH:<rule>:<x>` as a column name, and `ConnectorFailure` has no reason field;
  - `content_changed` and `stale_submission`, which only the store can detect (`F22/research.md:78-82`), cannot reach the backend as the BFF contract (`issues-positions-bff.openapi.yaml:604-610`) and T-APR-07 expect.
- **Fix:** before G3, write the three actions as a contract: an F-022 store overlay as F-006 did, or the 1.4.0 text of `record-store-webapi.openapi.yaml`. Give:
  - the path and `If-Match`;
  - the body (`Change`, `VersionId`, `SubmissionNumber`, `Comment`, `Approver`, `LogRequestId`, `LogDetail`) and each reply;
  - the status and `SRIH:<rule>:<reason>` for each refusal;
  - the 503 that names `srih_accesslogentryid`;
  - `x-data-class` on every field.

  Add `vendor-errors.ts`, `failure.ts` (with a reason field), `contract.ts` and the mock routes to CR-F022-03, and a unit test that every reason in `data-model.md` §6 survives the error mapping.

## Worth fixing
| ID | Sev | Location | Finding | Suggested fix | Rule |
|---|---|---|---|---|---|
| W1 | Medium | `record-store-delta.md:78-82`; `test-strategy.md:60`; `change-requests.md:20` | Outside simulated mode, the refusal covers searches and links "that name a position". But a person's link list, or `searchRecords` with no `tables`, can still return position rows. T-CON-04 tests neither case, nor `countRecords`, `listChangesSince` or F-006's scope change on a position. CR-F022-11 does not name `record-store-connector.ts`. | State the refusal for each port operation, as a mode check like `runSimulatedOnly`, not a filter on returned rows. Leave position tables out of a default search, and extend T-CON-04 | P18; IA-19; CF-04 |
| W2 | Medium | `record-store-delta.md:40-42` | The retry rules contradict each other: 429 and 503 are retried "for `openVersionState` only", yet `write-once.ts` repeats a write after 429 or 503. F-006's action is never repeated. | Give one row per action: retried failures, attempts, `Retry-After`, the breaker, and the expected reply for each of the five faults | IA-09; IA-10; CF-10 |
| W3 | Medium | `plan.md:416`; `issues-positions-bff.openapi.yaml:77-86`, `:913` | Outside simulated mode, `IssueView` requires `interactions` and `positions`, and `createIssue` with `fromInteraction` writes a refused row. The reply is undefined, and an empty list would wrongly say there are none. | State the reply of `getIssue`, `createIssue` and `linkToIssue` outside simulated mode, and test it in T-CON-04 | IA-10; NFR-AVL-10 |
| W4 | Low | `record-store-delta.md:15-17`; `plan.md:147` | `mapping.ts:97-98` treats a column with no `x-data-class` as `general`, and §1 does not say the new columns carry a class. | Give each new column its class from `data-model.md` §1. Have T-CTR-01 check `x-data-class` on every scalar field of new and changed contracts | API-09; CF-09 |
| W5 | Low | `record-store-delta.md:90-91` | The plan says sandbox runs the same contract tests, but T-CON-04 makes every new operation `unavailable` there until DEC-F022-05 closes. | Say so in `sandbox-handoff.md`. T-CON-01 and T-CON-02 pass in sandbox before the refusal is lifted | CF-13; CF-22 |
| W6 | Low | `docs/architecture/architecture.md` section 31 S1 to S8 | No sequence shows an expired sign-in (401) or a connector retry. | Add both, or one note pointing to F-006's path | IA-17 |
| W7 | Low | `plan.md:405-407` | Store calls are given only for the position page. `createIssue` reads up to 100 link targets and sends up to about 11 change sets (Inferred). | Give store calls per write door, or confirm `whereIn` reads | IA-11; NFR-PERF-10 |
| W8 | Advisory | `plan.md:450`; `record-store-delta.md:75-76` | DEC-F022-05's [Confirm] list leaves out whether the real store honours `If-Match` on a bound action, and how an access team per row narrows visibility while MS-17 holds. | Add both to DEC-F022-05 | MS-17 |

## Checked and found sound (Observed by reading unless marked)
1. Every touchpoint is SYS-006 through CON-08, status `baseline`, acting as the signed-in user, in Australia (`integration-catalogue.yaml:135-150`). There is no new system.
2. No direct call and no Graph scope (`plan.md:341-349`). `check_graph_scopes.py` was not run.
3. `PositionStorePort` sits beside the existing ports, and vendor names appear only in the connector and the mock.
4. Every scalar field of the backend contract has `x-data-class`, and no secret is in browser code.
5. A timeout after sending gives `outcome_unknown` and is never repeated. Writes use `If-Match` and `Idempotency-Key`. All five fault modes are tested for each new operation, and a partly saved issue lists the people not linked (T-ISS-08).
6. Every data class is allowed for SYS-006, and every component is in Australia.
7. The factory refuses `live`, and no touchpoint goes to a `never_integrate` system.
8. The records mock has its own folder and its own copy of the rights. Product code never imports mocks (T-PACK-04).
9. Nothing from the mock is offered as proof, and the DEC-F016-CR09 conditions are present.

## Sources used
| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/prompts/reviews/E12-integration-connector-review.prompt.md` | 2.7.0 | not recomputed |
| `F22/plan.md`; `F22/contracts/record-store-delta.md`; `F22/contracts/issues-positions-bff.openapi.yaml` | G3 draft; 1.0.0 | `634b28a053f3`; `17b824fb449e`; `7b0c80531588` (G3 pack) |
| `F22/data-model.md`; `F22/research.md`; `F22/test-strategy.md`; `F22/architecture/change-requests.md` | G3 draft | `6a2330b95fee`; `175ea0b3e033`; `05fc01104198`; `754afed93f61` (G3 pack) |
| `governance/semantics/integration-catalogue.yaml`; `integration-architecture-standard.md`; `connector-framework-standard.md` | 2.7.0 | `1b2e5801a998`; `7b5197993ef7`; `9ec22835bc2e` (plan.md) |
| `specs/006-access-model/contracts/record-store-access.openapi.yaml`; `connectors/record-store/`; `mocks/record-store/` | merged | not recomputed |

INJECTION-SUSPECT: none.
