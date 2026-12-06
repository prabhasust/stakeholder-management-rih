# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02 (architecture plan review) and E03 (security threat review) in `governance/prompts/reviews/`, the pass-1 findings, and the "Plan and checklist" list of `prompts/author-self-check.md`. This pass checks the pass-1 findings, what the fixes changed (`git diff HEAD` over the 19 changed files), and only new blocking issues. Read-only; no reviewed file was changed.

**First item, spec changes since G2 (expected stale).** **Observed**: `check_gate.py --gate G2` reports `STALE — spec.md changed after approval`. G0 and G1 PASSED; I relied on their records. `spec.md` now hashes to `75e5dc642c22…` (was `fe2a8e593cfb…`). It has three changes, all listed in `checklists/spec-changes.md` and decided in `review/plan-feedback-2.md`:
1. A heading, `### Questions and decisions (Q1 to Q8, spec feedback 1)`. This changes layout only (OI-F017-01, decision 8).
2. **FR-004 is narrowed.** A file attachment above the attachment ceiling is now refused as `bad_data` with no content (decision 6, DEC-F017-19).
3. A new **Story 1 acceptance scenario 8** for change 2.

When you approve G3, you also re-approve this spec. Change 2 is a requirement change, not just text.

## Pass-1 findings

| # | Pass-1 finding | Status | Evidence |
|---|---|---|---|
| B1 | `takeNotification` takes a single client state and opt-in state for a body that can hold several subscriptions | **Fixed** | The port now takes `lookup(subscriptionRef) → ExpectedSubscription \| null` and checks each entry on its own, in a fixed order (`unknown_subscription` → `client_state_mismatch` → `opted_out`). It reports `refusedCount` and `refused[]`, with one diagnostic per refused entry (`contracts/outlook-ports.md` lines 46, 50–57). The same change is in data-model §3.4, ADR-F017-03 (with the old design listed as rejected option A1), research R-04, CON-03 §2/§7/§11, architecture §10 B5 and S5, and threat model S-04/S-08/D-04/L-06. T-SUB-02 now has cases (c) one match and one mismatch, (d) mixed opt-in, and (e) a real multi-entry body from the mock. Mock OM-05 now batches entries from one change across subscriptions. A grep finds `expectedClientState` only in ADR-F017-03's rejected option. |
| B2 | The fail-closed privacy skip drops deletions | **Fixed** | DEC-F017-21: a `removed` change skips the privacy filter and carries only `eventRef` and `changeType`. Every other missing or unknown marking is still skipped. This is stated in data-model §3.2–3.3, CON-03 §3, the plan's "Access design", research, threat model I-02 and L-07, and privacy assessment PR-04. The owner is the security lead, who confirms before G5. T-CHG-01 now includes a deleted event, made through the mock's in-process `removeEvent`, which adds no HTTP control route. T-PRV-02 has the mixed `@removed` / unmarked `updated` case. |
| W1 | Contract files not parsed | **Fixed (moved to tasks)** | T-CTR-00 is the first task: it loads both OpenAPI files with `loadOpenApiContract` and compiles both schemas with `ajv`. The Spectral lint stays open for G5 (P5 row, open-items). It is honestly not marked passed. |
| W2 | 410 and `change_point_invalid` untested | **Fixed** | T-CHG-03 (stubbed 410 → `bad_data` `delta_expired`, nothing passed on, no new change point); T-CHG-04 (`change_point_invalid`, no request sent). |
| W3 | `readAttachment` request sequence not stated; T-ATT-02 wording | **Fixed** | Five-step sequence in `outlook-ports.md` lines 25–31 and CON-02 §3: `getMessage` with `$expand=attachments($select=…)`, then kind and size refusals, then `getAttachment`. T-ATT-02 now says "no `getAttachment` request". |
| W4 | No attachment ceiling (D-03) | **Fixed** | The ceiling is set by `CON02_ATTACHMENT_CEILING_BYTES`. Its value, 4,194,304 bytes, is labelled a **Proposal**. It is checked twice: on the listed size before `getAttachment`, and on the decoded content. It may be lowered but never raised. T-ATT-03 tests all three behaviours. **Observed**: the stated source holds. CON-05's ceiling is 4,194,304 bytes per file (`specs/007-document-store-connector/connector-specification.md` line 78, DEC-F007-07). |
| W5 | Stale branch-tip text | **Fixed** | `plan.md` line 49 and research R-14 no longer depend on any tip commit. |

## Blocking

None.

## Worth fixing

- **`plan.md` G2 approval note item 1, and the plan header line ("one heading added at plan feedback 2").** The plan says G2 is "stale by design for this one heading (no requirement changed)". That is wrong. `spec-changes.md` changes 2 and 3 narrow FR-004 and add Story 1 scenario 8. The G3 pack (line 9) and `spec-changes.md` state this correctly, so an approver who reads the pack is not misled. An approver who reads only the plan would think the spec re-approval covers a heading only. **Fix:** in both places, say "one heading, FR-004 narrowed by the attachment ceiling, and Story 1 scenario 8 added (see `checklists/spec-changes.md`)".
- **`threat-model.md` D-04.** The threat is "a caller's lookup that hangs or fails". The mitigation handles only a lookup that fails (it rejects → `unknown_subscription`). Nothing bounds a lookup that never settles, so one hung lookup stalls the whole `takeNotification` call. The Graph receiving route has to answer quickly, and that answer is F-018's, but the connector is what awaits the lookup. **Fix:** either set a per-lookup time limit in the port contract (a lookup that has not settled in time → that entry refused `unknown_subscription`) and add it to T-SUB-02 (b), or narrow D-04 to "fails" and record the hang case as F-018's in `review/replanning-items.md` row 1.
- **`spec.md` Story 1 scenario 8.** The scenario says the connector "does not ask the mail service for the content". That holds only when the listed size is above the ceiling. When the listed size is within the ceiling but the decoded content is above it, `getAttachment` is made and the content is then refused (port step 5; T-ATT-03's unit case). The outcome ("bad data", no content) is right in both cases. **Fix:** add "when the listed size is already above the ceiling" to the scenario's "does not ask" clause.

### Decisions made by the coordinator that a person still confirms (not findings)

None of these is marked `(assumed - pending review)`. Each is decided in plan feedback 2 under delegation, with a named owner. None contradicts an approved source, and none adds scope. DEC-F017-21 slightly relaxes fail-closed for `removed` entries. It passes no more than a `deleted` notification already passed under the design reviewed in pass 1, so it does not weaken that control.

| Item | Decision | Owner | When |
|---|---|---|---|
| DEC-F017-19 ceiling value | 4,194,304 bytes (Proposal, matches CON-05) | Architect | Before G5 |
| DEC-F017-20 residual C-03 | Nothing passed on; the caller re-reads the window | Security lead | Accept before G5 |
| DEC-F017-21 deletions | `removed` passes `eventRef` and `changeType` only. If SC-002's "in any part" is read to cover a bare reference, a spec change request is needed (`spec-changes.md` says so) | Security lead | Confirm before G5 |
| DEC-F017-13 engagers | The 20 `personaKey` `engager` users, 10 / 10 | Product owner | Approving G3 |
| OI-F017-02 | Stays in OI-09 with the catalogue owner | Catalogue owner | Before F-018's spec gate |
| FR-004 narrowing | Spec change 2 (see first item) | Product owner | Re-approving the spec with G3 |

## Checked and found sound

- **Fixes did not break the earlier passes.** The E02 and E03 items found sound in pass 1 still hold. The requirement-to-design map gains T-ATT-03, T-CHG-03, T-CHG-04 and T-CTR-00. SC-003 now also maps T-CHG-03. No new package, service, scope, route, hub table or cost. Removing a test event goes through the in-process store, so F-002's control contract is unchanged.
- **Statelessness is kept.** The lookup is called at most once per distinct subscription per body, and nothing is kept after the call (T-STL-01 unchanged). The caller never parses the Graph body (CF-03, FR-015).
- **Fail closed on notifications.** A rejected lookup, a `null` client state and an opt-in state other than `opted_in` all refuse the entry. An oversized or contract-failing body is `bad_data` as a whole, before any lookup (T-SUB-02 (f)).
- **Replanning items.** Row 1 and row 2 now ask F-018 for the lookup, `delta_expired`, `removed` handling and `attachment_too_large`.
- **G3 pack.** **Observed**: the SHA-256 of all 17 files listed in §1 match the files as they stand: spec, plan, research, data model, quickstart, ports contract, ADR-F017-03, CON-02, CON-03, both mock specifications, threat model, privacy assessment, test strategy, spec changes, open items and architecture.
- **Open items.** `checklists/open-items.md` separates what plan feedback 2 decided, with the person who still has to act, from what is still open (OI-F017-03, DEC-F017-11, the P5 lint, and the spec's OIs).
- **Human-owned files.** The run's uncommitted changes are only under `specs/017-…`, `docs/architecture/architecture.md` and `governance/packs/017-…/G3-pack.md`. None of these is human-owned.
