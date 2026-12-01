# Independent review: plan gate

Pass: 2

Blocking findings: 0

Gate state (Observed, this session): `check_gate.py --gate G2` reports G2 **STALE** because `spec.md` changed after approval. This is expected at the plan gate; the person re-approves the spec here. `check_gate.py --baseline` passed. I did not run the G3 check, because G3 is the gate under review. Hashes recomputed this session match the ones cited: `spec.md` `e47ecd0ebdc5`, `plan.md` `dba33ee824d6`, `requirements-quality.md` `e929afcc647b`, as in the G3 pack, `spec-changes.md` and every design file's "Sources used". `requirements-quality.md` has 44 ticked and 0 unticked items. Only `docs/architecture/architecture.md` is changed among tracked files, and it is not human-owned.

**What changed in the spec since G2** (first item, per the review prompt). `checklists/spec-changes.md` lists 15 rows. Rows 1 to 3 are the earlier ones (SC-002 wording, new SC-010, new SC-011). Rows 4 to 15 apply feedback #1: FR-012 (one permission `Directory.Read.All`; `User.Read` dropped), FR-017 and Story 4 scenario 4 (two segments), FR-014 and Story 3 scenario 6 (the F-002 meaning), FR-033 (review record, mechanical names), new FR-037, Story 2 scenario 12 and SC-012 (guest accounts), FR-009 (idle time-out), FR-011 (identity service's log is the record), and the terms and O-03 edits. Current spec hash is `e47ecd0ebdc5`. Re-approval is needed.

## Earlier findings

Blocking (all 8 **fixed**):
1. FR-012 permission against the plan: fixed. DG-02 decided, option C: one permission `Directory.Read.All`; spec, ADR-003, connector specification and mock follow it.
2. FR-014 meaning of the failure period: fixed. DG-16 decided; spec reworded.
3. FR-017 two segments against "one identifier": fixed. DG-04 decided; spec reworded; IT-47 and SIM-MCK-12 marked covered in part.
4. FR-011 "each sign-in outcome": fixed. DG-21 decided; spec reworded; the test-strategy FR-011 row names the mock request log as the record.
5. FR-033 review before use: fixed. DG-17 decided; approval record, log holds path and hash; T-30 and `seed-review-check.ts` enforce "before used".
6. Guest accounts: fixed. FR-037, SC-012, `guest_account` reason, step 7, T-29 and a refusal test, with a residual risk for the `acct` claim (DG-15).
7. Mode guard after signature check: fixed. `plan.md` "Backend design" step 4 now runs before any signature check, reads only unverified values, and only refuses; the refusal table and T-05 agree.
8. `TestTokenRequest` overrides: fixed. `omitScope`, `omitGroupsClaim` and `guestAccount` are in the contract.

Worth fixing: all applied, with one check noted. I confirmed each of these in the files: current spec hash cited everywhere; every open decision in the DG table (DG-01 to DG-25, with owner and gate); GTE-SEC-03 in P6; `X-Request-Id` on every reply including 400 and 429, and health endpoints with no 429; profile schema (simulated mode refused when `environment` is `client`, loopback pattern covers `127.x`, `[::1]` and `0.0.0.0`, applied to issuer, metadata, Graph and token URLs, `backend.rateLimit` added, the `timeLimitSeconds` > `slowNoticeSeconds` rule stated as a loader check); real-shape Graph schemas for parity with mock-only patterns kept in the mock's own tests, and CON-01 skips non-user members; SC-001 test goes through authorize, `submitSignIn` and `redeemToken`; T-11 pass criterion corrected; T-28 for key refetch; copied-token residual risk; "other-sim tenants" removed from the diagram and the architecture document's "Sources used" row now has a hash; fifteen packages named with licences (counted: 15 rows' worth, matching the text) and DG-01 recording pinning at install; DG-25 as its own line; CHK042 known limit recorded in DG-10; group names and job titles derived mechanically (DG-14 and "Seed and answer-key generation").

## Blocking
None.

## Worth fixing
- `plan.md` "Sources used" cites `reviews/plan-review.md` as "pass 1" with hash `d5b0ee3d686b`. This file replaces that review, so the row is stale. Fix: update the row when the plan is next regenerated. It changes nothing that is built.
- The licences in "New packages and licences" are marked Assumption and not read from the registry; no version is written. Both are accepted by DG-01 (check at G5), so this is a reminder to review the lock file, not a defect.

## Checked and found sound
- The new guest rule (step 7) sits before the hub-group check, returns 403 `not_allowed` with log reason `guest_account`, and has a threat row, a test, and a named residual risk when the `acct` claim is not configured (DG-15). No conflict with FR-034.
- Mode guard, key fetch and refusal table are now consistent: `mock_token_refused` can occur with the issuer's keys unreachable, as simulated mode (no internet, NFR-004) requires.
- Decisions DG-02, DG-04, DG-09, DG-16 to DG-24 record owner and date, and each spec change is listed in `spec-changes.md`. No requirement was removed.
- Open decisions with an owner and gate remain visible and none is passed by narrative: DG-03, DG-05, DG-06, DG-08, DG-10, DG-12, DG-13, DG-15, DG-25, O-01 (register entries, which keep P6 pending) and the invented name list (DG-07, before G4).
- E09 short check (DG-14), design level, **Inferred**: no AI behaviour is added; names come from a person-supplied list; group names and job titles are derived mechanically from baseline text, so no agent-written label exists. DG-14's remaining concern is settled by the plan text.
- The earlier "found sound" areas still hold: traceability FR-001 to FR-037 and SC-001 to SC-012; Constitution Check P1 to P20; ADRs; integration touchpoints; least privilege and token checks; logging allow-list; failure behaviour; STRIDE and LINDDUN coverage; cost model; processing locations; rollback.
- No human-owned file was changed by the run.
