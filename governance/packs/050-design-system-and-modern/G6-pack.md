**Blocked** (two convergence tasks open; one environment cause, port 3000)

# G6 pack — F-050 Design system and modern UI theme — prepared by the converge agent for human review

Approver: tech lead (held by the product owner under WVR-001). Date: 2026-12-07.

## 1. Outcome of this converge run

**No new tasks appended. `tasks.md` is unchanged by this run.** Phase 11 (T041 to T045) from the earlier converge run
already holds every remaining item; this run found no gap that it does not cover. A second Phase 12 would only repeat
T042 and T045.

| Task | State | Why |
|---|---|---|
| T041, T043, T044 | ticked | Evidence in `implementation-notes.md` "Convergence" (Observed there) |
| **T042** | **open** | `register-confirm` after `register-archive`: fix is in (`resetRecords` in `tests/e2e/framework-support.ts`), not verified; `npm run test:e2e` cannot start (`EADDRINUSE 127.0.0.1:3000`) |
| **T045** | **open** | Final run is not green: `npm test` had 3 files failing on the same port (`start-command`, `tls-web-dev-server`); e2e not run |

**Gate check (Observed, this session):** `check_gate.py --feature F-050 --gate G4` → GATE CHECK PASSED (WVR-001 noted).
`check-prerequisites.sh` could not run here (not executable, then approval refused), so the feature folder came from
`.specify/feature.json` and the files were read directly. **Not run in this session:** build, test, lint, type-check,
e2e, residency, graph-scopes. I did not re-run the 12-minute suite, since the port holder is outside this session
(`lsof` needs approval) and the run would fail the same way. Every result below is **Inferred** from
`implementation-notes.md` (the 2026-12-07 builder runs), not from this session.

## 2. Requirement classification (F-050 scope)

| Group | Class | Evidence (mode: simulated, from notes) |
|---|---|---|
| FR-001 to FR-006, FR-009, FR-010, SC-001, SC-002 (tokens, contrast, profile override) | met | contrast report 246 rows, 0 failing, three profiles; `token-use: 0 findings` in fail mode |
| FR-007, FR-008, SC-006 (motion, density) | met for F-050 screens | motion and density spec 14 passed; drawer, feed and Ask pane motion carried to F-051 |
| FR-011 to FR-015, FR-047, FR-048, SC-005 (primitives, words) | met | component and word tests inside `npm test` |
| FR-016 to FR-018, SC-004 (trust, card view) | met in simulated mode only | system tests against the answer key. **Real-store parity not shown** |
| FR-019, FR-042, SC-007 (theme, merged screens unchanged) | met, one note | F-010, F-013, F-014 suites passed in T040 run; locator and set-up changes listed for G5, including the `record-doors` raised-limit profile |
| FR-022 to FR-028, FR-049 (part), SC-009 (people directory) | met | people-directory e2e and component tests |
| FR-045, FR-052, FR-053 to FR-063, SC-012, SC-015 | met | style-guide specs; mode checks (sandbox 15, live 1, missing 14, unrecognised 14 passed) |
| FR-050, FR-051, SC-013 (pack 2.7.0, answer key) | met | pack tests, two identical builds |
| FR-046, SC-003, SC-014, NFR-001, NFR-002, SC-008 (proof) | met in simulated mode | axe 0 violations; worst p95 load 1,032 ms (3,000); first load 169,282 B gzip (173,532) |
| SC-007 whole-repo regression | **partial** | `npm test` 6,221 passed, 3 failed on port 3000; e2e 2 failed at T040 (T042) and not re-run since |
| FR-020, FR-021, FR-029 to FR-041, FR-044, SC-010, SC-011 | extra-to-scope: **carried to F-051** | `review/moved-to-F-051.md` |
| BRU-12, BRU-14 | routed (T044) | question to the spec owner in `implementation-notes.md` |
| NFR-UX-06, NFR-PRV-04 | not covered here | traced to F-051 |

Extra (unrequested) work: the two new offline wrappers (`vitest.design-system-offline.config.ts`,
`vitest.register-offline.config.ts`) and the F-013 `record-doors` test set-up change are rulings by the coordinator,
not spec items. They are listed for a person at G5 (F-014 TS-41 evidence still reads right after the split; no clash
with F-019's wrapper at rebase).

## 3. What a person must still run in sandbox (NFR-INT-11)

Evidence for access rules, AI behaviour, report security and Microsoft platform limits counts only from real services.
Nothing below has been run.

1. Card view and `trust` against the UST sandbox records store (parity with the mock); UAT-8.
2. Access probe against real doors (`recordDoors` was "not-tested" in the standalone probe).
3. Teams dark and contrast themes in a real Teams tab; UAT-9.
4. Spectral contract lint (P5, G3 condition 5): still Open for the tech lead.
5. gitleaks: not installed here, **not run**. No `npm run scan` script exists, so the security scan is `foundation-scan.test.ts` only.
6. Update `infra/profiles/ust-internal.proposed.profile.json` to 1.4.0 (T010 hand-off).

## 4. Open items and next steps

| # | Item | Owner |
|---|---|---|
| 1 | Find and free port 3000: `lsof -nP -iTCP:3000 -sTCP:LISTEN` | person at the machine |
| 2 | Run `npm run test:e2e` then `npm test`; if green, tick T042 and T045 (or run `/speckit-implement`, which will do it) | implementer |
| 3 | Traceability: 31 requirements listed untraced (29 carried to F-051; BRU-12 and BRU-14 routed). Accept as the carried list | tech lead |
| 4 | Re-approve G2 and G3 if STALE (spec coverage table, plan-document edits listed in the notes) | tech lead |
| 5 | Add the F-051 roadmap entry | product owner |
| 6 | Run the UAT scenarios in `specs/050-design-system-and-modern/uat.md` (draft, D09; none run) | people |

Recommendation: do **not** approve G6 until T042 and T045 close with a green run. Nothing in the findings is a
constitution violation or a missing P1 behaviour.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/050-design-system-and-modern/tasks.md` | Phase 11 as found | not computed |
| `specs/050-design-system-and-modern/implementation-notes.md` | 2026-12-07 | not computed |
| `specs/050-design-system-and-modern/uat.md` | draft | not computed |
| `governance/packs/050-design-system-and-modern/G4-pack.md` | revision 2 | not computed |
