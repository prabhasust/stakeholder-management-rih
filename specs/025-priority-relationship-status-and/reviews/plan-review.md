# Independent review: plan gate

Blocking findings: 0

Pass: 1. Reviewed against `prompts/independent-review.md`, E02 and E03, and the plan section of
`prompts/author-self-check.md`.

First item (spec changes): none. `spec.md` hashes to `917e7f28ce77`, the G2-approved text. `check_gate.py --gate G2`
passes (G2 is valid, not stale). I relied on that record and did not ask for the G2 pack. I did not run the G3 check.
The run changed no human-owned file. `git status` shows only files under `specs/025-…/`, the G3 pack and
`docs/architecture/architecture.md` (new §19, which the plan declares).

## Blocking
- None.

## Worth fixing
1. `threat-model.md` T-14 (spoofing): the test is given as "TS-02 (401)". `test-strategy.md` TS-02 only asserts that
   each of the 13 operations answers (not 404/501). No test asserts that a missing, expired or forged token gets 401
   with no hub data, or that identity and roles come only from the token (BE-08, BE-09). TS-01 only checks that the
   contract lists 401. The same applies to the 413 body limit on `recordAssessment`, and to the backend's own 429 with
   `Retry-After` (T-15 cites TS-26, which injects store throttles). Fix: add the 401 (no token, bad token, role claimed in
   a header or body), 413 and rate-limit 429 assertions to TS-02 or TS-26, with pass and fail wording, so that
   E03 checks 2 and 8 are met.
2. `relationship-bff.openapi.yaml`, `AttentionReason` (about line 759): `kind: status` does not require
   `relationshipStatus`, and `kind: no-contact` does not require `days`. A reason with no payload validates. Fix: make
   it a `oneOf` (or `if/then`) so each kind carries its own required field, and add a contract test for it.
3. `plan.md` "Access design" and `test-strategy.md` TS-06: FR-008 says every request that returns assessment values
   writes one log entry with field names and a record count. The plan says "one entry per request that opened opinion
   fields". It does not say which field names and count are logged for the derived views (priority list, map, heat map,
   needs-attention status reason, list chip). Those return a status and a position, and they read the four scores.
   Fix: add a one-line table of door → logged field names → count basis, and have TS-06 assert it.
4. `plan.md` "Performance and reliability" and `nfr-verification-plan.md`: Home's row calls `listNeedsAttention` (a
   budget of up to 62 store calls) on every Home load. For holders it also writes an access-log entry on every Home
   load. TS-33 times the needs-attention page but not Home. Fix: add Home with the row registered to TS-33 and to the
   store-call budget list, and state in a sentence whether a Home load is expected to produce one log entry.
5. `plan.md` DEC-F025-10 and `research.md` R-13: G2 note 1 asked the plan to settle the "exactly 4 needing attention"
   set. The plan says the existing pack's stale count is "not measured". Resolution is deferred to the first generator
   task, after G4. If the count is off, a product-owner decision then reopens a spec-level number (SYN 9.4,
   SC-004) mid-build. It is a named decision with an owner and a deadline, so it is not silently deferred. Fix: count the
   current pack's stakeholders with no confirmed interaction in over 60 days at T and record the result, so (a) or (b) is
   chosen at G3.
6. `plan.md` "Constitution Check", P5: the OpenAPI file was not machine-parsed (the plan and pack say so, and TS-01 is
   the first task). I spot-checked that the cross-file targets exist by name: 006 `RequestId`, `IdempotencyKey`,
   `NoStore`, `RetryAfter`, `HubUserToken`, `Problem`, `Sensitivity`; 014 `Kind`, `HubUserRef`; 013 `PageSize`, `Cursor`;
   023 `SettingIfMatch`. I did not resolve every `$ref` or the section each name sits in (parameters or schemas). I
   counted 13 operations (7 read, 6 write). Every operation I read lists 401, 429 and 503, and every object schema sets
   `additionalProperties: false`. Treat P5 as open until TS-01 passes, as the plan does.
7. `contracts/relationship-bff.openapi.yaml` `recordAssessment`: the plan does not say what happens when the same
   `Idempotency-Key` arrives with a different body (the UUID v5 id is derived from stakeholder, caller and key, so the
   second, different assessment would be answered with the first). F-006's kept-reply rule may already cover this. If it
   does, cite it. If not, state the behaviour (replay or 409) and test it in TS-10.
8. ADVISORY (E03 check 10): the threat model does not restate that mock tokens work only on mocks and no mock is
   deployed to a client. F-025 adds no mock of its own beyond RS-22, so a pointer to the F-005 control is enough.

Assumed defaults and proposals for the approver (confirmed by approving G3; none contradicts an approved source,
weakens a control or adds scope):

| ID | Default proposed |
|---|---|
| DEC-F025-02 | Status and the four scores required; sentiment and comment optional |
| DEC-F025-05 | Reuse `stale.days`; two new setting rows; statuses 1 to 4; days 1 to 3,650; missing → fail closed |
| DEC-F025-06 | A non-holder's list, map and heat map answer 200 with `assessmentAccess: false`, not 403 |
| DEC-F025-07 | Priority ties by name then id; needs attention owned first, then name, then id |
| DEC-F025-08 | A shared map point is sized by its highest urgency; 20 members; "and N more" |
| DEC-F025-09 | Message wording in `relationship-screens-ui.md` UI-06 |
| DEC-F025-11 | Pack version is the next free minor version at rebase |
| DEC-F025-01, -03, -04 | Approve the seven change requests (CR-F025-01 to -07). CR-F025-06's two patterns must be accepted before G4 (OI-F025-04) |

Q2, Q3 and D12 stay with the compliance owner (OI-F025-01). The restrictive interims stand: no score shown, and opinion
views for column-profile holders only.

## Checked and found sound
- Requirement map: FR-001 to FR-028, NFR-001 to NFR-003 and SC-001 to SC-010 each map to a component and a TS row in
  `plan.md`. I read FR-001 to FR-024 against the contract and data model and found no contradiction. The weighted-sum
  order equals the FR-009 weighted-average order, because the weight total is the same for every stakeholder. The
  score is never returned.
- Constitution Check: all 21 principles are listed and mapped to gate-control ids. Every GTE id used exists in
  `governance/gates/gate-catalogue.yaml`. Open items (P5, P7's D14 confirmation, P8, P21) are shown as open, and
  WVR-PERF-01 is shown as a waiver and not as a pass.
- Plan, data model and contract use one spelling for states, fields and reasons (`relationshipStatus` against the
  stored `statusRating`, `assessmentAccess`, `settingsReady`, the §5 reasons). The 13 operations in the plan, the
  contract, the threat model and the tests agree.
- Observed claims I re-checked all hold: `stale.days` at `hub-records.ts:245`; `lastContactOf`, `currentAssignments`,
  `peopleSeenInRole` and `accessOfNamedUser` exist where cited; the records mock's highest rule is RS-21 (it is already
  used twice, as the pack says); the Node, npm, TypeScript, Vite, Vitest, React and `jose` pins match `package.json`;
  constitution 1.6.0. The commands exist, and `test:perf:relationships` is correctly marked new.
- The G3 pack hashes for the plan, contract, data model, test strategy, threat model, open items and
  `architecture.md` match the files as they stand.
- Threat model: seven elements, 18 STRIDE threats and 5 LINDDUN flows, each with a control and a test row that has pass
  and fail wording. Least privilege holds: no new service identity, and every read and write runs as the user (connector
  impact, P6). Missing assignment facts, hidden-field settings and weights fail closed.
- Integration: CON-08 / SYS-006 only, with the records mock changed together (CR-F025-02). No direct call. Live mode
  stays refused. CON-10 is not used. The simulated-versus-sandbox split is stated.
- Simplicity: no new package, service or table. Every addition in the Simplicity check names the requirement that needs
  it. Changes to merged features go through change requests (public contract change to F-014 included, additive and
  versioned).
- Cost and rollback: zero new licence and cloud cost, with the reason and the owner. The rollback names its data
  consequence (append-only rows stay) and the dependency order if F-027, F-030 or F-034 have merged.
- `docs/architecture/architecture.md` §19 has context, containers, data flows, six text sequences each with a failure
  path, processing locations and rollback.
- Residency: everything is local and loopback, hosting is F-011, and no new region or service is added.
- I ran no build, test, lint or scan: this is plan stage with no code. Evidence above is Observed by reading and `grep`.
