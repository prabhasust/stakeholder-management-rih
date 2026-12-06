# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02 and E03, the earlier review (pass 1), and `review/plan-feedback-1.md`. Inputs: `plan.md`,
`data-model.md`, `contracts/*` (including the new `bff-job-control-relay.openapi.yaml`), ADR-006, `threat-model.md`,
`test-strategy.md`, `ring-fencing-residency.md`, `connector-specification-con-01-f009.md`, `review/impact.md`, the G3
pack and the F-009 section of `docs/architecture/architecture.md`.

Gate state (**Observed**, this session): `check_gate.py --gate G2 --feature 009-joiners-movers-and-leavers` and
`--baseline` both report GATE CHECK PASSED. `spec.md` still hashes to `78b6708d75b2…`, the G2 hash, so the spec has
not changed and there are no spec changes to list. Every hash in `G3-pack.md` §1 matches the file on disk. No
human-owned file was modified; the only new files under `governance/` are the G2 approval record and the packs.

## Earlier findings (pass 1)

| # | Finding | State |
|---|---|---|
| B1 | `readAt` taken at the run finish; rule 1 used `>` | **Fixed.** data-model §1, §3 rule 1 (`≥`), §6, §10; port §2 (`startedAt` taken before the first request); architecture Sequences 1 and 3; TS-F009-CONF-08 tests S+59:59 → 200 and S+60:00 → 503 on a throttled run |
| B2 | DEC-F009-04 (a) let an administrator leaver use job control until token expiry | **Fixed.** Option (b): ADR-006, relay contract, data-model §11, port §7a, P7 row, ring-fencing row 15 and line 18, T-21, T-22, TB7, P-06, TS-F009-JOB-01 to JOB-04. Plan says no waiver is needed, which is now true |
| B3 | Late pick-up event not raised when the pick-up stops | **Fixed.** Health check on its own one-minute timer, registered as `directory-pickup-health`; `stop()` leaves it running; HLT-01 covers down, stopped and a run that never returns; HLT-02 covers both; HLT-05 covers the trigger |
| W1 | Duplicate events with more than one replica | **Fixed.** `flow.failed` is keyed on `lastSuccessSlot`; the shared Dataverse outbox is stated as **Observed**; duplicate `permission.change` is accepted and documented; EVT-03 and HLT-06 test both cases |
| W2 | DEC-F009-03 understated the restart gap | **Fixed.** DEC-F009-03 and T-13 (likelihood H) say "every working day" |
| W3 | Disabled account with no group left | **Fixed.** Kept through `getUserAccount`; TS-F009-CONF-09 |
| W4 | Support access on documents | **Fixed.** Port §6, source tree, ELV-01 and ELV-02 document cases |
| W5 | Retry rule mismatch | **Fixed.** Profile schema, port §1, CON-01 delta §6 and §7 and data-model §7 agree |
| W6 | Contracts not parsed or linted | **Not fixed; carried by product-owner decision.** Lint goes to G7. The node parse the feedback asked for was refused in the author's session, and a Python parse was refused in this one too. A person should still run the parse command in `plan.md` "Carried checks" before approving |
| W7 | Checklist stage not run | **Closed by decision** (speed-up D, 2026-12-03); `checklists/open-items.md` and `spec-changes.md` now exist |
| W8 | P-04 register entry | **Carried** to the register owner, as decided |
| W9 | IT-24 row said "Simulated only" | **Fixed.** test-strategy line 27 |
| W10 | 503 message misdescribed the cause | **Fixed.** The decided text is used in every contract, ADR-004, data-model, research R-11, architecture and MSG-01 |

## Blocking

None.

## Worth fixing

These are inconsistencies the fixes introduced. None changes what is decided, but the first two could mislead the
implementer.

- **`data-model.md` §11 ("forward … with the caller's bearer … unchanged") and `contracts/directory-access-port.md`
  §7a (doc comment "forwards the bearer … unchanged")** contradict ADR-006, the relay contract's description and plan
  P6. Those say that in a client environment the backend forwards an **on-behalf-of token for the background
  service's audience**, and that only in simulation is the persona's mock token passed on. Forwarding the backend's own
  bearer unchanged would either fail F-012's audience check, or tempt someone to widen that check. Fix: in both places,
  write "the caller's identity in the form F-012 accepts (on-behalf-of token when hosted; mock token in simulation)",
  and give `JobControlRelayDeps` a token source.
- **`contracts/bff-job-control-relay.openapi.yaml`, `relayGetRun` and `relaySendBackHeldAsideItem`** declare no
  `400`. The contract's own description says the backend applies input limits (400) on every route, for example a
  `runId` that is not a uuid or an `itemRef` that fails its pattern. TS-F009-JOB-04 requires every reply to validate,
  so a 400 on these routes would fail it. Fix: add `"400": {$ref: "#/components/responses/Relayed"}`, or a backend
  400 response, to both.
- **`data-model.md` section order.** The sections run §7, §11, §8, §9, §10. Move "11. Job-control relay" to the end,
  or renumber, so that cross-references such as "data-model §11" stay easy to follow.
- **`data-model.md` §1, disabled accounts kept.** There are two small gaps:
  - A kept disabled entry "is not read again". A user who is later re-enabled but not added back to a group keeps
    getting 401 `not_signed_in` until the process restarts, instead of 403. Both responses refuse, so there is no
    control gap. Say so in the text.
  - Each user who leaves every group adds one `getUserAccount` call to the run, and one failure fails the whole run.
    A large group clean-up could make many calls and get throttled. State the expected worst case, or note that a
    run that fails this way keeps the old record (fail closed) and that the late pick-up alert covers it.

### Recommended defaults for the approver to confirm

All the decisions below were made by the product owner in plan feedback 1. None contradicts an approved source.

| Decision | Decided | Comment |
|---|---|---|
| DEC-F009-01 | 15 / 60 / 30 / 20 s / 3 | Sound now that `readAt` is the run start |
| DEC-F009-02 | Full read instead of delta (ADR-003) | Acceptable at this scale |
| DEC-F009-03 | (a) accept the restart gap, every working day | Frequency now stated; security lead accepted it |
| DEC-F009-04 | (b) relay through the backend | The hosted guarantee that nobody bypasses the relay rests on F-011's private-network rule (T-21), checked by a person. Simulated tests prove only the relay's refusals |
| DEC-F009-05 | (a) nested groups not expanded | Fails closed; the client's identity team is told |
| DEC-F009-06 to 08 | Merge F-006 and F-007 first; profiles by a person; `$select` copies checked by a person | Conditions, correctly kept outside the plan |
| CR-F009-01 to 03 | Additive contract changes, including the new relay routes | New public API routes are covered by ADR-006 and CR-F009-03, as AGENTS.md requires |

## Checked and found sound

- **Fail-closed arithmetic.** `lastSuccessAt` and `readAt` are the same instant, so the alert (30) always comes
  before the first 503 (60). The loader enforces `alertAfterMinutes < membershipMaxAgeMinutes`. `groupSeenAt` uses the
  finish time, so a gain asks for exactly one refresh, with no loop.
- **Relay design.** The relay runs the full chain on confirmed groups before forwarding: token, membership, hub
  group, roles, then the decision. A refusal forwards nothing, and JOB-01 asserts 0 requests at the background
  service. The background service still decides on its own, so the narrower decision applies. The base address comes
  only from the profile (loopback in simulation, `https` when hosted), and HLT-04 tests that. The relay logs no body,
  no `oid` and no token (P-06). No web screen calls job control today (**Observed**: `apps/web/src` has no
  job-control caller), so no existing direct path is left open in the web app.
- **Health timer.** It is independent of the read timer, and `stop()` stops only the read timer (port §2, §5, §7).
  The "never returns" case is tested (HLT-01 c).
- **Replicas.** The shared outbox's alternate key on `eventKey` is cited as **Observed** code. Both cases have tests
  that fail on 0 events.
- **Trace.** FR-001 to FR-029, NFR-001 to NFR-003 and SC-001 to SC-013 still map to design and tests. The new tests
  CONF-08, CONF-09, HLT-05, HLT-06 and JOB-01 to JOB-04 each have a pass/fail condition.
- **Residency and permissions.** The relay target and the backend are in Australia or on loopback. `getUserAccount`
  uses the same read-only `Directory.Read.All` purpose, so no new Graph scope is added. The on-behalf-of permission is
  recorded for the app-registration owner (impact.md).
- **Pack integrity.** Every G3 pack hash matches the file on disk (**Observed**).
- **Prompt injection.** None found in the files reviewed.
