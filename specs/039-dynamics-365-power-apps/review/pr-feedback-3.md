# pr gate feedback #3

PR gate, round 3: decided by the coordinator under DLG-001, taking the most restrictive option where the draft left a choice. The branch is now merged with the base that holds F-031 and F-042 (merge-step; F-039 renumbered to pack 2.34.0, architecture section 34, seed-routing rules 20-23, review records GEN-037 and GEN-009-R27). Do not merge the base again and do not renumber.

1. Blocking 2, sendOnce in mocks/ring-fence-probe/door-registry.ts: revert it. probeRecordDoors sends every request as before, using input.send directly. A change to the access probe is a change to the ring-fence evidence and a security control; DLG-001 does not delegate it, so the coordinator takes the most restrictive option (revert) and records open item OI-F039-PROBE-REUSE for the product owner. Keep the powerAppToken in the register plan entry; that part is right.

2. tests/system/access-probe-register.test.ts: keep the full register plan (do not cut targets: fewer targets means less ring-fence evidence). Raise its timeout from 600 s to 1,200 s, with a one-line comment saying why (F-039 added doors, so the probe asks more questions; about 525 s alone), the same as access-probe-risks. This replaces round 2 point 3 ("do not raise its timeout"), which the coordinator withdraws. List both timeout changes, with their reasons, in implementation-notes.md and the pack. Run the file alone and record the time as Observed.

3. Blocking 1, assistant-offline: settled. Observed by the coordinator on 19 Dec 08:03-08:07 UTC: tests/integration/assistant-offline.test.ts run alone in a clean checkout of the base commit 39aace2a92 fails, 244 s, in its nested assistant-outside-send run (recordsFingerprint, expected 0 received 1), the same failure as on F-039. Record it in implementation-notes.md as a base failure with that evidence, and tick T063 and T066.

4. Ports: F-042 took 3455, 3456 and 3457 on the base for its warehouse, reference database and reporting mocks. Move F-039's mocks to free ports: Dynamics 365 mock (SYS-015) 3455 to 3464, portal site mock (SYS-019) 3456 to 3465, app client mock (SYS-024) 3457 to 3466. Change every place F-039 names them (system-definition.ts, start-system.ts, the mocks, the connector settings, F-039's OpenAPI files, ADRs, contracts notes, SANDBOX-HANDOFF, runbook and release notes), and record it as a change request in implementation-notes.md. Leave F-042's entries as they are. Run tests/integration/local-start.test.ts and local-smoke-start.test.ts alone.

5. data/synthetic/config/directory-changes.json: set reviewRecordId to GEN-009-R27, the record merge-step wrote. Then run npm run generate. tests/unit/f009-pack.test.ts TS-F009-GEN-02 must pass alone.

6. tests/fixtures/messaging-seed/seeds-before.json: the merge took the base's copy. Re-record it after your last regeneration, and fix the F-039 comment in tests/unit/messaging-seed.test.ts so it names the files F-039 changes and the current review record ids, and check the "other seed files" count.

7. Earlier features' tests on this base: data-quality-pack and data-quality-earlier-keys keep every base check and both set-asides (F-042's and F-039's). Do not reorder pack items: F-039's items follow F-042's, which follow F-031's data quality items (DEC-F031-PACK-01, CR-F042-01). In generate-pack.ts, make the comment above f039Inputs say its items come after F-042's wider-backend items.

8. implementation-notes.md: mark the round 1 and round 2 "Current state" sections as superseded, and update "How to read this change" to pack 2.34.0 and the review records GEN-037 and GEN-009-R27. A reviewer must not read a closed question as open.

9. Run alone, and record as Observed: access-probe-register, access-probe-risks, record-door-probe-interaction-ids, admin-probe-requests, access-plants, f009-pack, data-quality-pack, data-quality-earlier-keys, messaging-seed, activity-pack, capture-pack, f022-pack-seed, door-inventory, local-start, local-smoke-start. Then run build, lint and type check. Do not run the full npm test; the coordinator runs the gate suite.

10. Commit by cause in the format T### [FR-###] summary. Restore test-results/ (git checkout HEAD -- test-results), and commit nothing under it. The G3 and G4 documents the merge and T066/T067 changed are re-approved by a person at the code gate; do not change them further.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
