# Independent review: plan gate

Pass: 1

Blocking findings: 0

Reviewed against E02 (architecture plan), E03 (security threat) and the plan items in `prompts/author-self-check.md`. Files read: `plan.md`, `contracts/data-quality-bff.openapi.yaml`, `threat-model.md`, `test-strategy.md`, `cost-model.md`, `ring-fencing-residency.md`, `connector-impact.md`, `privacy-assessment.md`, `architecture/CR-F031-01`, `architecture/ADR-F031-04`, `architecture/CR-F031-11`, and parts of `data-model.md` and `contracts/digest-notice-job.md`. I did not read the other ADRs or CRs in full, or `research.md`, `quickstart.md` and `nfr-verification-plan.md`.

## First item: what changed in the spec
Nothing. `spec.md` hashes to `da35b4f06d32`, which matches `governance/approvals/031-data-quality-stewardship-and/G2.yaml`. `check_gate.py --gate G2` passed (**Observed**; the WVR-001 single-approver note is in force to 2027-03-31). No stale-G2 caveat applies.

## Blocking
None.

The one item that comes close is DEC-F031-01 (CR-F031-01). Option B, the recommended one, needs FR-016's sentence "MUST NOT read or write the record store with no user present" replaced, and that sentence is in the G2-approved spec. The plan states this plainly, marks the gate control "Open" instead of passing it, and sets out Option A with its consequences. The G2 record told the plan to raise this as a G3 change request. It is the owner's decision and is not delegated, so it is a decision for the approver and not a defect. See the table below.

## Worth fixing
1. `data-model.md` §3 (line 75) lists `stewardState` as five values: `named | none | left | no-role | cannot-open`. `contracts/data-quality-bff.openapi.yaml:535` (`RecordDataQuality.stewardState`) and `contracts/data-quality-answer-key.schema.json:105` add a sixth, `not-stewarded`. The data model gives no meaning or rule for it. This breaks the self-check rule that plan, data model and contracts agree on states. Fix: add `not-stewarded` to the data-model definition (issue or internal person, FR-029), or drop it from the contract.
2. `changeDigestChoice` (openapi, `PUT /api/v1/me/digest-choice`) takes no `If-Match`, although `DigestChoiceView` returns a `version` and the CON-08 write can conflict. The operation also declares no 412. Two tabs saving at once would silently overwrite each other. Fix: add `IfMatch` and 412 `Conflict`, or state that last write wins and drop `version` from the view.
3. Threat model, E2 and E3: there is no denial-of-service or cost-amplification threat for the doors. Summary, list and digest work out from full table reads per request, and the digest can return 500 items per section. The contract has only the per-client rate limit. T-17 covers the job only. Fix: add a threat with a control (page and read caps, store-call budgets from TS-43) and a test.
4. `plan.md` Technical Context ("Storage") and `digest-notice-job.md:70` keep the notice-request outbox in memory, with a durable store handed off to F-011/F-012 DEC-F012-02. The plan does not say whether F-012's per-item idempotency record survives a restart. TS-30 tests "one request per user per week" only within one process. A restart within the same digest week could send a second notice. This is simulated-only and the hand-off is named, but there is no gate by which it is decided. Fix: add a Decisions row with an owner and gate, and say that hosted use needs a durable idempotency store.
5. `plan.md` line 88 says the OpenAPI file "has not been machine-parsed". I could not parse it either, because the tool needed a permission. I read the whole file and found no structural problem: every object sets `additionalProperties: false`, and the 9 operations each list 400, 401, 403, 429 and 503 (**Observed** by reading, not parsed). TS-01 is correctly the first task. Keep it first.
6. The plan cites F-014, F-006 and F-013 operations by `$ref` into other features' contracts. If one of those paths moves, TS-01 catches it. No action beyond keeping TS-01 first.
7. `architecture.md` §31 is headed "proposal, plan stage". Change this to the final label once G3 is decided. This is housekeeping.

## Assumed defaults and decisions for the approver
| Item | Default taken | Note |
|---|---|---|
| DEC-F031-01 / CR-F031-01 | Option B, a narrow listed no-user settings read | The owner decides. It needs the FR-016 sentence changed, the SYS-006 `acts_as` words changed (human-owned) and RS-38. Option A returns the plan to G3 and leaves Moved unmet. |
| DEC-F031-02 to -11 | Approve CR-F031-02 to CR-F031-11 | Additive changes to merged features. The owners are named. |
| DEC-F031-12 to -17 | Message wording, review date shown to all who may open the record, month arithmetic, measure definitions, list order | Marked Proposal. |
| OI-F031-09 | Moved is cleared only by F-009 and F-014 | Consistent with the G2 record (OI-07 rejected). |
| Assumptions (plan "Assumptions taken") | Most restrictive reading | None contradicts an approved source. |
| OI-F031-02, -03, -04 | Real store role, D12 decision, D14 confirmation | People's decisions, correctly left open and not marked passed. |

## Checked and found sound
- E02 check 1: the "Requirement-to-design map" covers FR-001 to FR-029, NFR-001 to NFR-005 and SC-001 to SC-012. Every TS id cited in the plan and threat model exists in `test-strategy.md` (TS-01 to TS-47).
- Check 2: the Constitution Check lists P1 to P21 against catalogue controls. Every `GTE-…` id used exists in `gate-catalogue.yaml`. Open items are marked Open and none is passed by narrative. The constitution version difference (1.6.0 against the spec's 1.4.0) is disclosed.
- Check 3 and 10: no new package, service or model. The Simplicity check ties each addition to a requirement id and a simpler option. The six ADRs have real alternatives.
- Check 4: cost is stated as zero with reasons and an owner (`cost-model.md`). Rollback is stated and complete.
- Check 6: `docs/architecture/architecture.md` §31 has context, containers, data flows, six sequences with failure paths, processing locations, rollback and the option A variant.
- Check 7: the integration table names connector, pattern, matrix row and mock for every touchpoint. There are no direct calls, which NFR-INT-06 permits. CON-08 and CON-01 are used with existing mocks, and RS-38 is added with its connector change.
- Checks 8 and 9: custom code is limited to the web app, the backend-for-frontend, the background service and connectors. Nothing derived is stored, and the outbox holds no record data. The processing-location table gives a location for every component. CON-01 residency is flagged to confirm (REG-002, existing).
- E03 checks 3, 6, 7, 8 and 10:
  - Every business read and write is as the signed-in user.
  - The three service uses are listed with reasons.
  - There is no scope or secret in the browser.
  - The role step runs before any store read, so the hub administrator gets no name or count (G2 option C, T-03, TS-03).
  - A refusal test exists for each rule: TS-03, TS-07, TS-10, TS-13, TS-41.
  - Mock tokens are bound to simulated mode (RS-38, T-15, T-16).
  - A kept reply is re-decided before replay (T-09, P7).
- E03 checks 1 and 2: 22 STRIDE threats plus a 5-row LINDDUN table cover the web app, the doors, the job, the sync and the pack. Each control names a test with pass and fail wording. Notices carry fixed text only (T-13, TS-32).
- Contract completeness: 401, 403, 429 and 503 on every operation, `additionalProperties: false` throughout, and error bodies by `$ref`. No undeclared properties; the digest items have no value or field-name member (FR-017, T-11).
- Baseline decisions: the plan builds on mocks and synthetic data only, with no AI (decisions 1, 2 and 4). No live connector and no tenant sign-in.
- `AGENTS.md` and `CLAUDE.md` are untouched. The agent-context step is skipped and the plan says so.
