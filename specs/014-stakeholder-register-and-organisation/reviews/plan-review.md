# Independent review: plan gate

Pass: 4

Blocking findings: 0

I reviewed this pass against E02 (architecture plan review), E03 (security threat review) and the pass 3 finding. I took
`review/plan-feedback-3.md` as the written decision on that finding. I read the changed parts of
`architecture/CR-F014-01` (part B and its tests), `threat-model.md` (E7, T-21, T-23, P-04), `plan.md` (summary,
DEC-F014-13, OI-F014-08, assumptions, alternatives and trace rows), `test-strategy.md` (TS-15, TS-25, TS-28, TS-44),
`data-model.md`, `connector-impact.md`, `nfr-verification-plan.md`, `ring-fencing-residency.md`, `privacy-assessment.md`,
`research.md`, `contracts/register-answer-key.schema.json`, `checklists/open-items.md`, `checklists/requirements.md`,
`review/impact.md`, `docs/architecture/architecture.md` §10 (new S6) and the G3 pack §5. I also read the existing code
the fix depends on: `services/bff/src/access/access-reads.ts:139-145`, `services/bff/src/records/records-gateway.ts:54`,
`connectors/record-store/port.ts:169` and `mocks/record-store/SPEC.md` (RS-09, the RS id list).

**Gates before G3.** In this session the permission settings refused `check_gate.py --baseline` and `--gate G2`, so
both are **not run**. I relied on pass 3, which ran both (**Observed** then): the baseline passed with WVR-001 in force,
and G2 was STALE only because `spec.md` changed after the spec was approved. Approving G3 re-approves the spec. A person
should run `check_gate.py --baseline` before approving. **Observed this session:** I hashed all 33 files in the G3 pack
§2 table, and every hash matches. `git status` shows that the only changed file under `governance/` is
`governance/packs/014-…/G3-pack.md`, which belongs to the agent. No change to `AGENTS.md`, `CLAUDE.md`, `prompts/`,
`.github/` or `.claude/`. No human-owned file was changed by the run.

**What changed in the spec since G2 (first item).** Nothing changed in this round. The `spec.md` hash is still
`b6229c14b703…` (pass 2 and pass 3), and `requirements.md` iteration 6 and `spec-changes.md` record no spec change. The
spec changes still to be re-approved at this gate are SCH-01 to SCH-23. FR-020 still says "MUST confirm before G3".

## Pass 3 finding

| # | Finding | Status |
|---|---|---|
| B1 (pass 3) | Change-history values (class `security`) reachable by any user who may open the record, through F-006 `access-reads.readChangeHistory` and the mock's RS-09. The CON-08 test persona was any business persona | **Fixed.** Each part of feedback 3 is done. (a) CR-F014-01 part B adds `AuditCallContext`, with its own private mark, made only by `createAuditCallContext`, and offering the history read only. With a user's `CallContext`, `readChangeHistory` is **unchanged** (action, user, time). I checked that F-006's path really calls with the user's context: `access-reads.ts:144` → `request.store` (`UserRecordStore`) → `records-gateway.ts:54` `connector.readChangeHistory(context, …)` (**Observed**). So F-006 cannot pass values on, whatever door calls it later. Outside simulated mode the connector answers `unavailable` (no audit credential). (b) The mock adds RS-19 and the identity `records-audit`: `changes` go only to `records-audit` and to no persona's user call. `records-audit` is refused on every other operation and on user routes. The id RS-19 does not clash with RS-01 to RS-18. (c) TS-15, TS-25 and TS-28 read as the audit call context. The new TS-44 is the negative test: a business user through F-006 gets entries with no `changes`, and every persona in `seeded-hub-users.json` gets none. It also has a type test, a cast test, an import scan and the non-simulated `unavailable` check. Its fail conditions would catch the defect. (d) T-21's control states the enforcement. The new T-23 covers a user route obtaining the audit context. DEC-F014-13, the replaced ASSUMPTION, the new non-simulated ASSUMPTION and G3 pack §5 all match |

The fix broke nothing that affects the build. The contract still has no history route. No new package, service,
scope, data class or cost was added. CR-F014-01's rollback still holds, because the new context is additive.

## Blocking

- None.

## Worth fixing

All three items are on text this round changed. None changes what gets built in F-014's simulated scope.

- **`threat-model.md` T-23 and `architecture/CR-F014-01` part B, tests B (the import scan).** The scan checks only for
  a *direct* import of `createAuditCallContext` under `services/bff/src` and `apps/web/src`. A helper in another
  folder, for example under `connectors/` or `packages/`, could import it and be imported by a BFF route, and the scan
  would still pass. Outside simulated mode the context answers `unavailable`, so no real value can leak in F-014. The
  gap is in the early-warning control only. **Fix:** make the check transitive, for example a dependency-cruiser rule
  that forbids any path from `services/bff/src` or `apps/web/src` to `createAuditCallContext`. Or state that
  `createAuditCallContext` is exported only from a test-support entry point.
- **`architecture/CR-F014-01` part B, row "mock `store.ts`".** The CR does not say how `records-audit` proves who it
  is to the mock. The existing service persona uses a run-bound token issued at run start (`mocks/record-store/SPEC.md`
  line 11), and `records-directory-sync` follows it. **Fix:** say that `records-audit` uses the same run-bound,
  simulated-only token, so that a static mock token cannot present it.
- **`plan.md` P17 row (line 120).** It still says "the compliance reviewer's history door, once S6, removed". §10 now
  has a new S6 with different content ("Change-history values: a user's history read and the audit call context").
  The count of six is right, but a reader may think the removed door came back. **Fix:** say that S6 is now the
  change-history-values sequence (plan feedback 3).

## Proposals and defaults the approver confirms by approving

| ID | Default | Contradicts a source? |
|---|---|---|
| DEC-F014-05, -07, -10, -11 | As in pass 1; decided as proposed in plan feedback 1 | No |
| DEC-F014-14 | Approve CR-F014-06 part A (`approve` grant condition `unverified-stakeholder` for SRIH Data Steward) | No |
| `earlierName` holds the latest rename only | Assumption, most restrictive | No (FR-021) |
| `rollUpComplete: false` above 300 visible people | Proposal; full roll-up carried to F-036 | No (plan feedback 1 item 6) |
| One 503 fallback on every `listAbove`/`listUnder` caller outside simulated mode | Decided (plan feedback 2 item 3) | No; the most restrictive choice |
| Audit call context (`AuditCallContext`, `records-audit`, RS-19) | Decided by plan feedback 3 (replaces the pass 3 "audit persona" assumption) | No; it now meets the data-classification standard v2.4.0 |
| `AuditCallContext` outside simulated mode → `unavailable`, no audit credential in F-014 | Assumption, most restrictive | No |
| Create form shows the primary owner read-only; tree capped at 500 nodes | Assumptions (G3 pack §5) | No |
| OI-F014-09 (duplicate timing) | Left open for the security lead before G5 | Approval does not decide it |

**Still for a person at G3 (not a finding):** the compliance owner and the security lead must record the D14
confirmation required by FR-020 in the G3 approval record (OI-F014-10). The approver must also decide DEC-F014-01, -09
and -14 (the change requests on F-005, F-013 and F-006).

## Checked and found sound

- No route, schema, UI path or answer-key entry gives the history values to a user. The answer key's `history`
  description now names the audit call context, not a persona.
- The user-context path of `readChangeHistory` and F-006's `ChangeHistoryEntry` are unchanged in the design. This
  matches feedback 3 (a) and needs no CR against F-006 behaviour.
- RS-19 keeps RS-09 as the rule that decides whether a persona may read a history at all. It only removes `changes`,
  so F-006's existing history tests are unaffected.
- The new architecture S6 and the connector-impact row match CR-F014-01 part B, including the `unavailable` path
  outside simulated mode and the run-time check (`isAuditCallContext` false for a cast).
- OI-F014-08 now also names the audit identity and its Dataverse privilege as work for a later feature. No open item
  is marked passed.
- The hashes of the 33 key files in the G3 pack match the files as they are now (**Observed**).
