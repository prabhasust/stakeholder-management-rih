# Independent review: tasks gate

Pass: 2 (E05 test adequacy; the earlier pass-1 review was read first, then each fix was checked, then what the fixes changed)

Blocking findings: 0

Gate check (earlier gates only): `check_gate.py --feature 007-document-store-connector --gate G3` **Observed** FAILED with STALE only. It flagged G2 for `spec.md`, and G3 for `data-model.md`, `plan.md`, `quickstart.md`, `research.md`, `threat-model.md`, `contracts/document-store-graph.openapi.yaml` and `contracts/document-store-port.md`. Tasks feedback 1 and 2 changed exactly these files and say they are re-approved at this gate. The G4 pack §1 lists the same eight files. I recomputed the hashes of `spec.md` (`faeba7bbea25`), `plan.md` (`6f7c9c20abd2`), `data-model.md` (`0086f10db2c7`), `test-strategy.md` (`be52ed41c00b`), `mock-specification.md` (`560f503f8ede`), the port contract (`acd5392bc786`) and `tasks.md` (`50a70c384e3f`). **Observed**: all match the pack. I did not run the G4 check.

`review/tasks-feedback-2.md` repeats feedback 1 word for word, so I checked it as one set of decisions.

## Earlier findings

| Pass-1 finding | Status | What I checked |
|---|---|---|
| Blocking 1: the cross-scope removal was made as the service (C1) | **Fixed** | Spec FR-006 and FR-008 (lines 254, 256), FR-011 (259), plan P6 (line 67), ADR-003, the port contract, the OpenAPI `deleteItem` security (`userDelegated`), threat model E8, S-01 and E-04, `connector-specification.md` §Acts as, `ring-fencing-residency.md` and `architecture.md` lines 17, 431 and 514 all say: removal as the user, service for folder set-up only. The remove check (DS-10) runs before any copy. The prefix guard is kept as the second guard. T047, T053, T057, T058, T062, T064 and T078 are revised. New T095 adds the two failing tests the decision asked for (T-MOV-13, T-ID-04). No text still gives the service a removal. |
| Blocking 2: no mechanism linked the documents mock to the SYS-010 audit read (T071) | **Fixed** | `mock-specification.md` "Audit events" and plan DEC-F007-18 state the mechanism. T093 (failing test) and T094 (recorder) come before T071. T075 no longer says "fix the gateway wiring". **Observed**: F-008's `AuditLogRecord` (`audit-labels-mock.openapi.yaml` line 579) has the `FileAccessed`, `FileModified` and `FileDownloaded` operations, `id` of at most 64 characters, and `auditData` with `additionalProperties: false`. Carrying the request id in `id` is therefore the only option that leaves F-008's contract unchanged. Its rows' `permittedViewers` are MOCK-READONLY-PERSONA and MOCK-TEST-PERSONA (`data/synthetic/audit-items.ts` line 118). |
| Worth fixing: T002 waits for F-008 | Fixed | **Observed**: F-008 is merged at `64b5000`, and T002 now records the real audit mock shape. |
| Worth fixing: "24 seeds" hard-coded | **Partly fixed** | T019 now counts the files at run time, and the count of 24 is correct (**Observed**: `data/synthetic/seeds/` holds 24 files). The literal is still in T027 and T087 (see Worth fixing). |
| Worth fixing: P5 Spectral deadline | Fixed | Plan P5 (line 66), T088, "Expected open results" and the G4 pack all name G5. |
| Worth fixing: plan-stage files not hashed | Fixed | G4 pack §1, second table. The hashes I recomputed match. |
| Worth fixing: SC-013 F-018/F-024 clause | Fixed | Added to T089 and to the SC line of `tasks.md`. |
| Worth fixing: Story 4 s20 change notifications | Fixed | Spec line 156 and FR-020 line 271. |
| Worth fixing: T006 TLS 1.1 case red until T045 | Fixed | Stated in T006, the Phase 2 checkpoint and "Expected open results". |
| Worth fixing: no first-failing-run row for T009, T046–T048 | Fixed | T003 pre-fills a row for each, pointing to the test that covers it. |
| Worth fixing: T071 depends on F-008's audit mock shape | Fixed | T002 records the shape, and T093 validates against it. |

## Blocking
None.

## Worth fixing
These come from what the fixes changed, so the pass-2 rule allows them. None of them changes what gets built, but each should be settled before an implement run hits it.

- **`tasks.md` T078 conflicts with T021 and T095(b).** The fixes added two tests that deliberately send a `DELETE` with a service token to the mock (T021 DS-06; T095(b)). T078 now scans the mock log for the whole F-007 run and "fails on the first service-token request outside the set-up list", and `deleteItem` is outside that list. As written, T078 fails because of those two deliberate tests. An implementer would then either weaken the guard or stop after three failures (G04).
  - Fix: scope T078 to requests the connector sends. For example, exclude runs or requests that a test marks as sent directly, or check only the connector-side call log. Say which in T078.
- **T093's "exactly one event per operation" does not give the expected event list.** Under the mapping in `mock-specification.md` "Audit events", a cross-scope move also makes:
  - a `FileAccessed` for the delete-guard `getItem` of the `from` file (T053, T058);
  - a `FileModified` from SYS-010 for the `applyLabels` call inside the move;
  - `FileModified` from SYS-010 for the label call on a store.

  The remove check's `listPermissions` and the folder `getItem`s map to no event. A test author has to guess the count, and a guessed count is either wrong or loosened until it passes.
  - Fix: in T093 (or T-MCK-09 in `test-strategy.md`), list the exact events, with operation and `nn`, that the read, download, store and cross-scope move sequences produce.
  - Also say that one recorder assigns `nn` across both mocks, so a documents-mock event and a SYS-010 label event under the same request id never share an `id`.
- **DS-10 is missing from the mock description.** `mock-specification.md` line 21 now says the mock applies DS-01 to DS-10. But T023, T031, test-strategy T-MCK-03 (line 72), the Phase 3 goal (`tasks.md` line 84) and plan lines 14, 63 and 208 still say "DS-01 to DS-09". The description test therefore passes with DS-10 missing, which is a gap against FR-021 (the description states the rules the mock applies).
  - Fix: change these to DS-01 to DS-10 and assert DS-10 in T023.
- **T071 does not name the persona that calls `readAuditEvents`.** New events get `permittedViewers` "as F-008's audit rows set them", which means MOCK-READONLY-PERSONA and MOCK-TEST-PERSONA (**Observed**, `audit-items.ts` line 118). If the test reads as SEED-USER-001, who made the call, it sees nothing.
  - Fix: name MOCK-TEST-PERSONA as the reader in T071 (and T093). Optionally assert that SEED-USER-001 sees no event, as the refusal case.
- **The literal "24" is still in T027 ("commit the re-derived 24 seeds") and T087 ("with its 24 seeds").** The count is correct today, but this is the leftover part of pass-1 M1.
  - Fix: refer to "the seed count T002 recorded".
- **Feedback item 9 cannot be applied as written (N2).** **Observed**: `sdd/F-006` has no commits beyond `main`, and neither `DEC-F006-21` nor `srih_incompletemove` exists on `main` or `sdd/F-006`. The decision names a plan that does not yet exist. T002 and T009 fall back to the data-model §1 names and list any renames. That is a sensible default, but it differs from the decision text, so the approver should confirm it when approving (see the table below).

## Checked and found sound
- **E05 check 1 (a failing test before the build):** every FR and NFR in the Coverage table (`tasks.md` lines 268–310) has a test task.
  - The new tasks keep that order by position: T093 comes before T094 in Phase 3, and T095 sits among the Phase 6 tests before T057 and T058.
  - The rule is stated in "Required task types" and analysis N4.
  - FR-034 now has T093 and T071 as tests that fail if the recorder or the CON-12 read is missing.
- **E05 check 3 (unhappy paths):** new refusal cases have observable outcomes:
  - remove not permitted before any copy: `forbidden`, `remove_not_permitted`, the mock log ends at `listPermissions`, nothing in `_srih-move` (T095a; and T052 for moves within one library);
  - a service-token `DELETE` is refused (T021, T095b);
  - a refused call records no audit event (T093).
- **E05 check 4 (grant and refusal):** DS-10 has a grant (SEED-USER-004 removes in T053; a user with `write` in T021) and refusals (`readOnlyPersonas`, MOCK-READONLY-PERSONA in T021, T052 and T095).
- **E05 check 5 (connector):** unchanged and still complete (T004, T020, T024, T065, T068, T069). Nothing is lost on a removal failure: T053 checks that the old item is still returned and that a repeat completes with one copy.
- **E05 check 6:** the new tests use SEED-USER-nnn and the mock personas only. Audit `SiteUrl` uses a `simulated.invalid` address.
- **E05 check 7:** T088 now also hands over:
  - the DS-10 vendor fact;
  - the recycle-bin behaviour after a user delete (OI-F007-RB);
  - the real Microsoft 365 audit feed for documents;
  - Spectral, with its G5 deadline.
- **The C1 decision has its two required tests.**
  - "A user without delete in the old folder is refused before any copy": T095(a), plus T052 for the within-library case. FR-006 applies the check to both kinds of move.
  - "The service identity is never used for a removal": T095(b), T078 and T037. T064 gives the service credential to the folder set-up module only.
- **Human-owned files:** the run changed nothing under `governance/` except the G4 pack and the analysis report under `governance/packs/`, which are the agent's (A6 rule 5). It did not change `prompts/**`, `.github/**` or `AGENTS.md`.
  - T094 changes F-008's mock code (`mocks/sys-010-audit-labels/`). That code is not human-owned, and the change is additive.
  - F-008's contract file is untouched. T094's test requires F-008's mock suites to still pass. The G4 pack (§3.3) states this.
- **Analysis:** one current count, `Critical Issues Count: 0`. Every run-1 finding is listed with where it was applied. The new N1 to N4 are shown in both `analysis.md` and the G4 pack.
- **Traceability:** `check_traceability.py` passed (per the G4 pack; I did not re-run it).
- Each new task names its requirement ids, files and test, and uses the commit format.
- The `[P]` marks stay off same-file tasks. `server.ts` (T029, T094) is listed in the same-file order.

## Assumed defaults and open proposals for the approver
| Item | Where | Default taken | Why it is not blocking |
|---|---|---|---|
| N1 DS-10 remove-check mechanism | data-model DS-10; T047; T088 | Read the old folder's permissions as the user and match them against the token's `groups` claim (**Proposal**, [Confirm] under DEC-F007-11) | It fails safe: if real SharePoint does not show the right this way, moves are refused rather than allowed. Simulated mode does not depend on it. A person confirms it before the first sandbox run (T088). |
| N2 F-006 held-move field names | plan DEC-F007-05; T002, T009 | Use the data-model §1 names until F-006's plan exists, then rename and list each rename | F-006's plan does not exist on any branch (**Observed**). The approver confirms this fallback by approving. |
| N3 request id carried in the audit event `id` (`DOC-{client-request-id}-{nn}`); moves and label changes map to `FileModified` | `mock-specification.md` "Audit events"; DEC-F007-18 | As stated | This keeps F-008's approved contract unchanged. Widening F-008's contract is a replanning item for F-008. |
| Spec defaults Q1, Q5 and Q8, "(assumed - pending review)" | spec Story 2 s6, FR-006 | Unchanged from G2 and G3 | They were already listed at the earlier gates. The feedback did not change them. |
