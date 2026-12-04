# G5 pack — 009-joiners-movers-and-leavers — prepared by agent for human review

**Blocked.** Implementation is **partial**: 33 of 60 tasks are ticked and 27 are open. The foundation is built and
tested end to end: the backend now decides every request on what the directory last said (the seam, T031). Several
user stories are not built yet, and the pack-user acceptance tests cannot run until a person reviews the regenerated
identity seed (GEN-010). Do not approve G5 on this pack. It is here so a person can see the state, review the
foundation, and decide how the build continues.

Every result below is **Observed** on 2026-12-04 in this session unless it is marked **Inferred**. The implementer made
no commit; the sdd driver's `wip` snapshots hold the work.

## 1. What you are approving (nothing yet: the state, for review)

SHA-256 hashes, first 12 characters (`shasum -a 256`), of the files as left. The full list of changed files is
`git diff --name-status 5c6dedd` (the pre-implement base).

| File | What it is | SHA-256 |
|---|---|---|
| `services/bff/src/auth/auth-decision.ts` | Step 5a: `confirmMembership` after verification; confirmed groups replace the token's; `MembershipSource` required | 622f74a9f142 |
| `services/bff/src/auth/token-verifier.ts` | Three refusal reasons; `iat` | 2dcaa00943a0 |
| `services/bff/src/auth/jose-token-verifier.ts` | Returns `iat` | 76057c7720dd |
| `services/bff/src/api/problem.ts` | `token_predates_change` header; CR-F009-01 503 words | aed956d041c7 |
| `services/bff/src/server.ts` | One F-004 log line per membership refusal; problem per data-model §3 | 2bd72cc7c842 |
| `services/bff/src/start-backend.ts` | Builds and starts the pick-up and health timer; waits for the first read; returns `{server, directoryPickup}` | 45a132aa7620 |
| `services/bff/src/directory-access/confirm-membership.ts` | The five rules (pure) | fb82e747d793 |
| `services/bff/src/directory-access/directory-pickup.ts` | Scheduled, all-or-nothing directory read | 6a946c777b05 |
| `services/bff/src/directory-access/membership-record.ts` | The in-memory record | fb77378244e6 |
| `services/bff/src/directory-access/diff-memberships.ts` | Changes between two reads | b85353e09b19 |
| `services/bff/src/directory-access/access-change-events.ts` | `permission.change` and `flow.failed` through F-008's outbox | 8123ce0af66f |
| `services/bff/src/directory-access/pickup-health.ts`, `pickup-health-timer.ts` | Late pick-up warning | 6f6f97323b43, 25a5b932956e |
| `services/bff/src/directory-access/pickup-settings.ts` | Profile rules the schema cannot state | f35a433d9fe2 |
| `services/bff/src/directory-access/support-access.ts` | `supportAccessFor` (built, **not yet called**: T055) | 6e20320f768d |
| `connectors/entra-directory/directory-connector.ts`, `graph-mapping.ts`, `index.ts` | CON-01 `listGroupMemberAccounts`, `getUserAccount`, `refusedGroupIds` | d23ae20501a9, 4ef6017ce628, 58b595859853 |
| `mocks/identity/identity-engine-intake.ts`, `identity-run-state.ts`, `graph-routes.ts`, `status-route.ts` | Identity mock 1.1.0: change route, engine intake, account reads | 8f584879633d, 9d763c5fa765, d498053de37f, ef09223cd34c |
| `packages/access-model/job-action-target.ts` | `JOB_ACTION_TARGET` moved, value unchanged | bd4bd8cb4c84 |
| `scripts/simulated-pickup-directory.ts`, `scripts/start-local.ts` | Local start builds CON-01 for the pick-up | 87b22d492dba, b8d4d371d1ca |
| `apps/web/src/shared/api/bff-client.ts`, `shared/direct/msal-client.ts` | One forced refresh and one retry on `token_predates_change` | 6986cf383ab6, 4b3eb636ed33 |
| `apps/web/src/features/sign-in/sign-in-messages.ts`, `shared/shell/shell-messages.ts`, `features/shell/components/HubUnavailable.tsx`, `features/shell/hooks/useShellSession.ts` | CR-F009-01 503 words, at sign-in and in the shell | 8818a6cd89c5, ef00098c997a, 13cccf49a692, 42f90deb7181 |
| `data/synthetic/seeds/sys-001-changes.json`, `data/synthetic/seeds/sys-001.json` | Pack 2.5.0 change records; identity seed regenerated (GEN-010) | 552e380fe3cf, e325f29b242c |
| `specs/009-joiners-movers-and-leavers/tasks.md` | Boxes ticked only | e8ac7c696949 |
| `specs/009-joiners-movers-and-leavers/implementation-notes.md` | Progress, assumptions, first failing runs, "How to read this change" | 792672a5e514 |

**Plan documents changed by approved tasks** (G3 reports them STALE; re-approve here): `data-model.md` (T002,
953d958fc1e8), `contracts/directory-access-port.md` (T002, 544a6d4f40ea), `contracts/bff-job-control-relay.openapi.yaml`
(T003, 9b79c7799f97).

**Other features' approved files changed** (re-approval needed):
- `specs/006-access-model/contracts/access-answer-key.schema.json`: `packVersion` 2.5.0 (885fca323eb7). This follows F-007's precedent.
- `specs/010-web-app-shell/contracts/environment-profile.schema.json`: `directoryPickup` and `jobControl` (T006, faa57637f12e).

**Existing F-004, F-006 and F-010 tests changed.** No assertion was weakened. The table is in `implementation-notes.md`, "Existing tests changed".

`governance/approvals/009-joiners-movers-and-leavers/G4.yaml` appears in the diff. The driver's 11:29 snapshot captured it. The implementer did not write it.

## 2. Summary in five lines

1. **Seam done (FR-001 to FR-004, FR-007, FR-010):** every request is now decided on the directory's membership record. It fails closed:
   - the record is 60 minutes old or there is none: 503;
   - the account is disabled: 401;
   - the token is older than a group gain: 401 with `token_predates_change`.
2. **Built and tested:**
   - CON-01's two reads;
   - the identity mock's change route and engine intake;
   - pack 2.5.0 change records;
   - the pick-up, its events and its health;
   - the web app's one retry and the 503 words.
3. **Not built:**
   - the job-control relay (T032, T034);
   - mover documents and the ring-fencing pack (T039 to T041);
   - events and health acceptance (T042 to T044);
   - simulation wiring and scenarios (T045 to T049);
   - support elevation wiring (T050, T052, T053, T055);
   - closing tasks T056 to T060.
4. **Waiting for a person:** T025 to T028 need the pack users of the reviewed identity seed (GEN-010) and the change-records review (GEN-009-R1).
5. **Checks:** build, lint, type check, validate, residency and Graph scopes pass. Tests: 4,537 pass, and 5 fail only on the missing GEN-010 review. Traceability fails on 4 ids that have no test yet. The scan was not run.

## 3. Trace coverage

`python3 governance/scripts/check_traceability.py --feature 009 --stage implement --report specs/009-joiners-movers-and-leavers/traceability.md` → **TRACEABILITY FAILED**:
- requirements without tasks: none;
- tasks without trace ids: none;
- ids in tasks but not in spec: none;
- **requirements without tests: FS-DQ-03, FS-R2-18, NFR-DAT-09, SYN-PRN-02.**

FS-DQ-03 and FS-R2-18 are listed as carried to other features in `implementation-notes.md`, "Out of scope or carried". NFR-DAT-09 (T027) and SYN-PRN-02 (T028) wait for their tests.

## 4. Review results

No independent E-review has run on this state. The full test run (`npm test`, 2026-12-04):
- 536 files: 4,537 passed, 7 failed, 28 skipped, 4 todo.
- Two of the 7 failures were mine, and I fixed them; both pass on rerun:
  - the foundation scan flagged fake token strings in a new test;
  - the smoke start counted the change-records file as a seed.
- **The other 5 failures** all stop on "The seed GEN-010 has no review record yet":
  - `records-seed-version`;
  - `records-offline`, which runs it;
  - `local-start-simulation` (2 tests);
  - `local-start-f008`.

`tests/unit/shell/use-shell-session.test.tsx` failed once in each of two parallel runs. Each time it was a different case, on a 1-second wait, and the first time was before any web change. It passed twice when run alone. **Inferred:** it is a timing flake under load.

## 5. Assumptions and open questions (owners)

Every assumption is in `implementation-notes.md`, "Decisions taken by default". Those needing a person:
- **Identity seed review GEN-010.** Owner: data steward. Write `governance/approvals/004-sign-in-with-entra/directory-review-GEN-010.yaml`.
- **Change-records review GEN-009-R1.** Owner: data steward.
- **T031:** `startBackend` waits for the first directory read before it resolves. The local start passes no support group, because it loads no F-008 security settings. Owner: tech lead.
- **T033:** the file is `packages/access-model/job-action-target.ts`, because the package has no `src/` folder. Owner: tech lead.
- **T036:** the shell's 503 words go in `shell-messages.ts`. `refused-message.ts` holds no 503 text. Owner: product owner.
- **P10 gap.** T029's integration part and T030 were written after the seam code, so no failing run was seen for them. The same is true of the T019 to T021 tests, from an earlier interrupted run. Owner: reviewer. Ask for a check against the pre-seam code if needed.
- **Secret scan:** not run, because gitleaks is pipeline-only. Owner: platform.

## 6. Changes since last approval

This is the first G5 pack for F-009.

## 7. Agent self-check

- **Rules followed:**
  - no commit, push or branch;
  - no human-owned file edited;
  - `tasks.md` changed only by ticking boxes;
  - synthetic data only;
  - no connector set to live, no tenant and no new Graph scope.
- **Checks run this session:**
  - `npm run build` ✔, `npm run lint` ✔, `npm run type-check` ✔ and `npm run validate` ✔;
  - `check_residency.py` ✔ (warnings only);
  - `check_graph_scopes.py` ✔;
  - `npm test`: 5 failures, all GEN-010;
  - traceability ✘ (4 ids);
  - gate check: G3 is STALE only for the three plan documents of T002 and T003, which is allowed.
- **Stop events:** none.
- **Injection suspects:** none.
- **Self-check (implement list):**
  - the behaviour is followed to the reply a caller receives: `f009-fail-closed`, `f009-bff-access-change`;
  - refusal bodies are validated against three contracts, and undeclared properties are refused;
  - the only gap is the P10 gap stated above.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G5 yet.**
1. Review the seam: `auth-decision.ts` step 5a, `start-backend.ts`, `server.ts`.
2. Record the GEN-010 and GEN-009-R1 reviews.
3. Then re-run implement for the 27 open tasks. T025 to T028 can then run on the pack users.
