# G5 pack — 039-dynamics-365-power-apps (F-039) — prepared by agent for human review

**Blocked.** T001 to T061 and T064 are ticked. T062 (NFR verification) and T063 (final checks, with the one full `npm test`) are not ticked, because the pack raise at T061 needs two human-owned review records before the started system will start (section 5, item 1). Everything else is ready for review.

## 1. What you are approving

Code, tests, mocks, seeds, documents under `specs/039-dynamics-365-power-apps/`, `docs/runbook-f039.md`, `docs/release-notes/f039.md`. The list is in `git diff`; the reading order is in `implementation-notes.md` "How to read this change". Hashes of the changed files: **not computed** (the branch is not committed by the agent).

Files outside F-039 that this branch changed, for a person to confirm:
- F-004: `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` 1.1.0 to 1.2.0 (stale G3 for F-004; re-approve here).
- F-006, F-009 contract schemas pinning the pack version (`access-answer-key.schema.json`, `access-change-answer-key.schema.json`, `directory-change-records.schema.json`).
- Earlier features' tests: version pins (`capture-pack`, `activity-pack`, `f022-pack-seed`), `tests/helpers/pack-version.ts`, the two seed fingerprint fixtures, `tests/security/migration-probe.test.ts` (adds the Power App token to its plan users and a message on one assertion), `tests/unit/framework-pack-items.test.ts`, `tests/integration/document-pack.test.ts`, `tests/contract/seed-routing.test.ts`.
- `packages/access-model/logged-read.ts` (exports `isRingFenced`), `data/synthetic/seed-access.ts`, `mocks/ring-fence-probe/*`, `connectors/saas-product/settings.ts` (CON-23 wrappers over the shared catalogue reader).

## 2. Summary in five lines
1. CON-19 (Dynamics 365, as the signed-in user), CON-21 (Power Pages, GET only, job `portal-submission-read`) and CON-20 (four Power App reads behind a reply filter) are built, with three mocks, 25 seeds at pack 2.32.0, and an answer key.
2. The BFF now tells the web app from a Power App by `azp`: app actions accept only a Power App, every other route only the web app.
3. All three connectors fail closed: SYS-015, SYS-019 and SYS-024 approve no data class and two have no Australian location (OI-01), so no record content leaves.
4. Live mode is refused everywhere; sandbox is a hand-off to a person (`sandbox-handoff.md`); nothing was deployed.
5. Open decisions for a person: the PAC-14/PAC-19 conflict, the run outcome for a disabled CON-21, the opt-in caller rule, and the review records below.

## 3. Trace coverage
`check_traceability.py --feature 039 --stage implement`: **Observed** "TRACEABILITY PASSED" (requirements without tasks: none; tasks without trace IDs: none; IDs not in spec: none; requirements without tests: none).

## 4. Review results (checks, all in this session)
| Check | Result | Evidence |
|---|---|---|
| build | ✔ Observed | "foundation: all placeholders build-accepted" |
| lint | ✔ Observed | "token-use: 0 findings" |
| type check | ✘ Observed, **not F-039's** | one error, `tests/system/record-cursor.test.ts(89,53)` TS2345 (F-022 file, on the base) |
| tests: F-039 files | ✔ Observed before T061 | caller-application 11, con-20 filter 11, con-20 actions 7, app actions 5, probe 3, modes-and-web 7, diagnostics 3, offline 2, test-only catalogue 8, portal job, dynamics routes, faults |
| tests: `tests/security/` in full | ✘ Observed before T061 | 5 failed of 1,501. Four were mine and are fixed and re-run green (access-model layering, foundation scan, the F-033 migration probe, and test fixtures); the fifth pair is an `apps/web` import cycle (`FeedCard.tsx` and `FeedInteractionCard.tsx`) failing `mock-boundary.test.ts` and `web-direct-call-boundary.test.ts`, not F-039's |
| tests: pack and seed files after T061 | ✔ Observed | `f039-seed-routing`, `messaging-seed`, `capture-pack`, `activity-pack`, `f022-pack-seed`, `f039-seed-items`, `f039-answer-key`, `f039-catalogue-entry` pass |
| tests: started-system files after T061 | ✘ Observed | `f039-start`, `local-start-simulation` fail: "The seed GEN-035 has no review record yet" |
| full `npm test` | **not run** | blocked as above; WVR-E2E-01 allows it once, in this round |
| secret scan (gitleaks) | **not run** | refused by this session's permissions; a person runs `gitleaks detect --config .gitleaks.toml`. The repo's own pattern scan (`foundation-scan.test.ts`) passes |
| `check_residency.py` | ✔ Observed | 0 region problems, 12 unrecorded locations (none F-039's) |
| `check_graph_scopes.py` | ✔ Observed | 0 problems |
| mode | simulated only | nothing run in sandbox or live |

**Simulated results are early warning, not evidence of access control** (NFR-INT-11, SIM-MCK-09). The access-rule evidence for NFR-RF-01 comes from the real services in a sandbox run by a person.

## 5. Assumptions and open questions
1. **Blocking:** `governance/approvals/004-sign-in-with-entra/directory-review-GEN-035.yaml` and the F-009 record `change-records-review-GEN-009-R25.yaml` (outcome `pending` in the generation log). Owner: product owner, who writes seed review records (T061 "Stop here"). After they exist, re-run T062 and T063.
2. **PAC-14 and PAC-19** (SEED-USER-003 reading organisation `…3003` and its people): the answer key says success; the web app and the contract say 404. The door gives 404; the test accepts it only where the web door also does, at most twice. Owner: whoever owns the key or the contract.
3. A disabled CON-21 ends its run `failed` (category `forbidden`), not `refused` as the task text says, because F-012's `refused` is for trigger refusals and widening it is a public-interface change.
4. The caller rule is on only when `BackendOptions.powerAppClientIds` is given; the started system always gives it.
5. A one-record app action by a user without the view right answers 403 (`role_refused`), where the web app answers 404, as the answer key requires.
6. `nextCursor` over 200 characters becomes null (the contract's limit), which ends paging early.
7. The probe counts a 400 or 503 from an F-039 door as a refusal (nothing carried). A person confirms.
8. Tests T044, T045 and the T050 guard were written after the code (no failing run of their own); the notes say so.
9. The pack raise changed `generationId` and `reviewRecordId` in the seeds as well as `packVersion`; the task text expected `packVersion` alone.
10. The user's Dynamics token in simulated mode is signed by the identity mock (OI-F017-03 open); no sandbox start-up wiring exists.
11. `ASSUMPTION:` the base version is 2.31.0 (no checkout here has a `main` ref; `chore/sdd-factory-setup` and the branch start both held 2.31.0). If another branch took 2.32.0, the number changes at merge.
12. Regression guards (T002, T008, T011, T020, T029, T049, T050, T051, T054) are listed with their mutations in `implementation-notes.md` for E06 and G5 to decide.
13. SIM §13 additions, owner: SIM owner (the mocks' left-out behaviour lists).

## 6. Changes since last approval
G3 documents changed by the tasks that named them: `docs/architecture/architecture.md` §32, ADR-F039-03 ("Built as"), CON-19, CON-20 and CON-21 specifications, the F-004 identity contract. G4: `tasks.md` changed by ticks only (**Observed**: the diff holds no other line).

### Update, pr gate round 3 (pack 2.34.0, GEN-037, GEN-009-R27; full detail in `implementation-notes.md`, "round 3")
**Ready for review.** This update supersedes the "Blocked" line at the top and items 1 and 2 of section 5.
- **Probe:** `sendOnce` is reverted (open item OI-F039-PROBE-REUSE for the product owner); the register plan keeps every target.
- **Timeout changes and why:** `access-probe-register` 600 s to 1,200 s (F-039 added doors, so the probe asks more questions; Observed alone 607.5 s); `access-probe-risks` 1,200 s (same reason; Observed alone 427.7 s); `local-start` six tests 5 s to 120 s (the start takes about 6 s with F-039's three mocks; Observed 11 of 11 pass).
- **Ports (CR-F039-PORTS-01):** Dynamics 365 mock 3464, portal site mock 3465, app client mock 3466 (F-042 holds 3455 to 3457). `tasks.md` still names the old ports in T022, T024, T026, T028 and T050 (ticks only); re-approve at the code gate.
- **Base failure:** `assistant-offline` fails alone on the base commit 39aace2a92 (coordinator, Observed); T063 and T066 are ticked.
- **Checks:** the 15 files named in feedback point 9 each pass alone; build, lint, type check pass; full `npm test` not run (the coordinator runs the gate suite).

## 7. Agent self-check (`prompts/author-self-check.md`, implement list)
- Counts match the spec: 25 seeds, 22 untouched but for version, generation and review ids; 20 scripted app calls; 4 offered actions; 8 probe doors. **Observed** by tests.
- Behaviour is implemented, not named: each requirement was followed to the caller's response in the integration tests. **Observed**.
- Tests failed first: yes for T043/T046, T049, T012, T014 to T020, T027; **no** for T044, T045, T050 (stated above).
- Responses match the contract: replies are checked by `replyFitsContract` and the OpenAPI validator in the tests. Three known departures are listed above.
- Nothing unsafe reachable: live is refused, unlisted callers are refused, the test-only catalogue view is refused outside simulated mode under `NODE_ENV=test` and no script names it (T-TOV-01, found and fixed at T051).
- `tasks.md` changed by ticks only. **Observed**.
- Checks: see section 4; not all pass (type check on the base, two `apps/web` cycle tests, the blocked started-system tests).
- Readability: simple functions, glossary names, comments that say why; the reading order is in the notes.
- Stop events: one (the review-record block). Injection suspects: none.
- Not done by the agent: no commit, push, branch, deploy, sandbox or live run.

## 8. Recommendation (the agent's, not a decision)
Do not approve G5 yet. Write the two review records, then re-run T062 and T063 (the full `npm test` once, gitleaks, `--changed` run). Then decide the items in section 5. If the full run is green apart from the base type error and the `apps/web` cycle, the agent recommends approving.

## Sources used
| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/tasks.md` | at G4, ticks only | not computed here |
| `specs/039-dynamics-365-power-apps/implementation-notes.md` | this run | not computed here |
| `prompts/author-self-check.md` | root file | not computed here |
