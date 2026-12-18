# Independent review: plan gate

Blocking findings: 1

Pass: 1. Followed `E02-architecture-plan-review.prompt.md` and `E03-security-threat-review.prompt.md`, plus the plan and checklist list in `prompts/author-self-check.md`. I relied on the G0 to G2 records. I did not run the G3 check, since G3 is the gate under review. Verdict: **Not ready until the one blocking item is closed by a person.** The plan is otherwise complete and consistent.

## Spec changes since G2 (first item)
None. **Observed** with `sha256sum`: `spec.md` is `38f05b030ac2`, the hash in `G2.yaml`. `checklists/spec-changes.md` says "None", which matches. G2 is not stale. I also checked the hashes the plan cites for the G2 record, the spec review, spec feedback 4, the constitution, the integration catalogue, the gate catalogue, the permission register, `pack.json`, `features.yml`, `package.json` and `functional-spec.md`, and the pre-change `architecture.md` (read from HEAD). All match.

## Blocking
- `plan.md` "Blocked for G3" and Decisions (OI-F032-SVC-TEAMS), `checklists/open-items.md`: `G2.yaml` says the plan gate does not pass while OI-F032-SVC-TEAMS is open. **Observed**: `governance/semantics/integration-catalogue.yaml` SYS-003 `acts_as` is still `"signed-in user"`. The plan sends Teams notifications as a service identity with no user present, so approving G3 now would approve a design the catalogue forbids. F-012 would also refuse the job at start. The plan states this honestly, so this is the one blocker rather than a defect in the plan. Fix: the catalogue owner and security lead add the service use to SYS-003 (the wording is drafted in `open-items.md`, option A), or decide option B (in-hub only) and the plan is revised. A person must do this before approving G3.

## Worth fixing
- `data-model.md` RS-45 and `threat-model.md` RR-02: a signed-in user may create a row with only `raisedBy` = caller and `teamsState` = `pending` constrained. Nothing constrains `recipient`, `record`, or `teamsAllowed`. A user calling the real store directly could therefore create a row for any recipient with `teamsAllowed = yes` on a restricted record. The Teams body is content-free and the list re-decides access, so the harm is a spurious prompt, not a leak. RR-02 covers "event without rows" but not "rows without an event". Add this case to RR-02 and to the sandbox hand-off in CR-F032-01.
- Retention is not closed. `data-model.md` RS-45 says "No delete". The threat model (C-01) leaves "store retention" to the compliance owner. `cost-model.md` sizes capacity as rows = events × recipients × retention days, which assumes rows are removed. The 30-day setting only hides rows from the list. So personal data (recipient, `readOn`) is kept without limit and no purge task or owner is named. Name a decision (owner, gate) for purging, or say plainly that rows are kept and state the DSAR erasure route. DEC-F032-11 covers only the list window.
- `plan.md` P10 row and DEC-F032-17: the scope-change route is F-049's and refuses every caller (**Observed** by the author). So RS-48, the "set to no" step the spec requires (FR-046), is reachable in the started system only through a test seam. The plan states this and marks it as a gap, not a pass. Keep it as an item the approver accepts knowingly. Do not let G5 read it as satisfied.
- `plan.md` Constitution Check, P5: Spectral is not in `package.json`, so contract lint is `NOT RUN`. This is correctly not marked passed. T-CTR-00 should be the first task and be kept in the G4 pack.
- `plan.md` P3 row says "PASS (reviewed by E06)". E06 is the code review and no code exists. Replace with "PASS at plan".
- `plan.md` Summary says "five backend doors"; the contract has six operations on five paths and the plan structure says so. Use one wording.
- `plan.md` "Processing location": SYS-003 residency is "Not recorded" (OI-03). The plan correctly blocks sandbox mode on it. Keep OI-03 on the G5 list.

## Assumed defaults for the approver

| Item | Default applied | Reviewer's note |
|---|---|---|
| DEC-F032-09 | `notification.ringFencedScopes` = `["retail-facing"]`; unreadable setting means every scope | Fails closed. The compliance owner confirms before G5 |
| DEC-F032-10 | Reminder steps at 09:00 Canberra | Matches P-07, accepted at G2 |
| DEC-F032-11 | List retention 30 days, count read limit 200 | See the retention item above |
| DEC-F032-07 | Mock self-throttle 30 requests per 1,000 ms, reused from F-017 | Test-only value |
| DEC-F032-13 | Pack 2.31.0 → 2.32.0, re-read the base first | Merge-order risk handled by the first data task |
| OI-F032-RACE | Accept one-call window of at most 30,000 ms, content-free message | The security lead decides before G5. Interim default is the more restrictive of the two choices offered |
| OI-F032-SVC-OUTBOX, OI-F032-CONSULTED | Catalogue wording drafted; job refused until listed | Due at G4. Story 1 scenarios 9 and 10 stay unmet until CONSULTED is closed |

## Checked and found sound
- Every FR-001 to FR-047 and NFR-001 to NFR-005 maps to a design element and a named test (plan "Requirement-to-design map"). Counts match the spec (47, 5, 12).
- Constitution Check lists all 21 principles. Every `GTE-` id cited exists in `gate-catalogue.yaml` (**Observed** by grep). Non-passes (P5, P6, P7, P9, P12) are stated as conditions, not passed by narrative.
- `docs/architecture/architecture.md` section 32 has context, containers, data flows, eight sequences each with a failure path, locations and rollback. It is a diff on a file only that section changed, and the base copy hash matches the plan.
- Contracts: every BFF operation lists 401, 403 and 429, plus 400, 404, 409, 413 and 503 where they apply. Every object schema sets `additionalProperties: false`. The Graph slice does the same, and it has no scope string. Identifiers (`NotificationKind`, `teamsState`, event keys, six kinds, five Teams kinds) are spelled the same across plan, data model and contract.
- Single decision point for the reclassification race is the conditional claim (RS-47) plus RS-48, with a stated one-call window and a test (T-RACE-01). This meets the G2 condition.
- The G3 change request and ADR for the F-006 change path exist (CR-F032-02, ADR-F032-03), meeting the G2 condition. Five ADRs cover tables, Graph send, decision point, raise path and mock.
- Threat model covers every element and boundary, with a control, test, pass and fail line each. LINDDUN table covers the new flows. No secret or scope in the browser or code; the mock accepts only its own tokens; the service identities are listed with reason.
- No direct calls, no new package, no new service. The Simplicity table ties each addition to a requirement ID. Cost and rollback are stated, with zero run cost and its reason.
- No human-owned file changed by this run (`git status` shows only the plan documents, the G3 pack and `architecture.md`).
