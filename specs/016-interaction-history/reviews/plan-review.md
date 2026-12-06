# Independent review: plan gate

Pass: 1

Blocking findings: 0

Reviewed against `E02-architecture-plan-review.prompt.md` and `E03-security-threat-review.prompt.md`, plus the "Plan and checklist" items in `prompts/author-self-check.md`.

**First item: what changed in the spec.** Nothing. `spec.md` hashes to `5e899892bce6`, the same as the G2-approved text. `check_gate.py --gate G1` (chain) and `--gate G2 --no-chain` both pass (Observed), so G2 stands and is not stale. The G3 pack hashes for `plan.md`, `data-model.md` and `interaction-bff.openapi.yaml` match the files as they are now (Observed).

## Blocking
None.

## Worth fixing
- `contracts/interaction-bff.openapi.yaml`, `SourceInput.reference` (line ~591) and `getInteractionSource`: the reference is free text of up to 2,000 characters ("An Outlook link or id"), and nothing in the plan, data model or threat model says how it is parsed before it reaches CON-02 or CON-03. T-14 says "`/me` paths only", but no threat covers a crafted reference (for example a path or id that points at another user's mailbox, or a document link outside the user's folders) and no test in TS-21 names that case. Fix: add a threat row and a TS-21 case. State the accepted forms (a message or event id pattern, or an Outlook web link parsed to an id), reject everything else as `source_not_openable`, and require the gateway to build the path from the parsed id only.
- Same contract, `SourceView.openUrl` (line ~723): `format: uri` allows any scheme. The browser follows this link, and it comes from a source system. Fix: add `pattern: '^https://'` and name the check in TS-21.
- `threat-model.md` T-15 says "non-owner always `source_not_yours`, whatever the connector says". The contract (`getInteractionSource`) and DEC-F016-10 say it only when the connector answers `not_found`. A non-owner who holds the same message in their own mailbox gets `opened`. Fix: make T-15 match DEC-F016-10 and say which behaviour TS-21 tests.
- `refuseHardDelete` (contract line ~274) declares no 400, though the `{id}` path is a uuid. Other operations declare 400 for the same reason, so a malformed id here is not a declared response. Fix: add `'400'`.
- `NotAllowed` response text (contract line ~761) says "a confirm by a non-owner of a confirmed-visible record". Confirming an already-confirmed record is declared 400, so the 403 `not_owner` case and the 400 case overlap. Fix: say which wins for a non-owner of a confirmed interaction, once, in data-model §6 and the contract.
- `plan.md` Technical Context "Scale and scope" says the Local pack has 150 interactions, but the spec's A-02 observes 171 interactions in seed 2.7.0 (and FR-033 requires reconciliation within 5% of 150). The plan does not say how the 171 and the 150 are reconciled. Fix: one sentence in the plan or `research.md`, or an open item for the synthetic-data owner (DEC-F016-06).
- `data-model.md` §4: the paragraph on post-filters sits between table rows, so the `owner` and `q` rows fall outside the table when rendered. Fix: move the paragraph below the table.
- `plan.md` P5 row and TS-01: the plan says the OpenAPI file has not been machine-parsed. I could not run a parser here either (permission refused). By reading, the file parsed as 12 operations (6 read and 6 write), every operation declares 401 and 429, and every object schema I read has `additionalProperties: false`. All the cross-file `$ref` names I checked exist in F-006, F-013 and F-014 (RequestId, IdempotencyKey, NoStore, RetryAfter, HubUserToken, Problem, Sensitivity, Action, PageSize, Cursor, IfMatch, Date, HubUserRef, ReferenceValueRef, WriteResult). That is Inferred, not a parser result. Keeping TS-01 as the first task is the right call.
- `connector-impact.md`: "View source / document" is a read, but it relies on the register's `Files.ReadWrite.All` entry (as F-007 uses it), when `Files.Read.All` is also registered. Not F-016's choice, since it reuses the F-007 gateway, but record in OI-F016-08 that a read-only scope would fit F-016's use.

## Assumed defaults for the approver

| ID | Default applied | Why it is not blocking |
|---|---|---|
| Q1 to Q5 | As approved at G2 | Settled at G2 |
| Q6 / OI-F016-04 / DEC-F016-07 | Relationship Owner may edit interactions linked to a stakeholder they own (option A, CR-F016-02 C). Engager "own and shared" is read as own only. | A follows FS 2.2 "Owned stakeholders" as written and adds no right beyond the baseline. It is broader than B. The G2 record asks the product owner to confirm it at this gate, and the clarifications file calls every default "most restrictive", which A is not. Say so when confirming. |
| DEC-F016-08 | Limits: 40 links, 10 topics, 40 types, 1,000-entry choice scan, 3 store pages per post-filtered call | Proposal values, cheap to change |
| DEC-F016-10 | Non-owner plus `not_found` gives "not yours"; document `not_found` gives one combined message | Restrictive, limits an existence oracle |
| DEC-F016-12 | `/interactions` shows only the restore-list links the user's rights allow | Adds no scope beyond FR-035 |
| DEC-F016-09 | Calendar-event sources answer `source_unavailable` until CR-F016-06 is approved | Restrictive default, and approval is due before G5 |

## Checked and found sound
- Requirement map: every FR-001 to FR-035, NFR-001 to NFR-003 and SC-001 to SC-013 maps to a component and a TS test. All TS ids cited (TS-01 to TS-37) exist in `test-strategy.md`.
- Constitution Check covers P1 to P20, each with its `GTE-` control, status and evidence. Nothing is passed by narrative: P5, P7's store-level draft enforcement, P8's calendar read and REG-004 are shown as Open, each with a named decision.
- All four G2 conditions are met or deferred with a reason. Condition 3 is correctly deferred to the next spec edit (OI-F016-07). Conditions 1 and 2 are in `ring-fencing-residency.md`, TS-03, TS-08, TS-25, ADR-F016-05 and data-model §2.
- Architecture: `docs/architecture/architecture.md` §12 exists (about 220 lines added) with seven sequences, S1 to S7, each with a failure path, processing locations and rollback.
- Boundaries: no direct call (NFR-INT-06), no service identity, no new Graph scope, no new package, no new service, and every connector has a mock (P4, P6, P15, P18). Live mode is refused.
- Contract: no undeclared properties on the schemas I read. `status`, owner, scope and sensitivity never come from a change body. `DELETE` on an interaction is always 403. Drafts and removed interactions share the one 404 body. Opinion fields are null and listed in `maskedFields`. No count, "+n" or gap exists anywhere in a response.
- Threat model: seven elements, 21 STRIDE threats and four LINDDUN flows, each with a control and a test. Residual risks (timing, store-level drafts, sandbox on-behalf-of) are named with owners.
- Cost and rollback: zeros stated with reasons, cost owner named, class proposed, rollback is a revert plus `npm run generate`. Versions and commands are exact.
- Nothing deferred silently: DEC-F016-01 to -12, OI-F016-01 to -11 and WVR-001 and WVR-002 are all named with an owner and a gate. The agent-context update is correctly skipped.
- No human-owned file was changed by this run (`git status` shows only `docs/architecture/architecture.md`, specs, and the G3 pack).
