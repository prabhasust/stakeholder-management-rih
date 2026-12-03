# G5 pack — 006-access-model — prepared by agent for human review

**Needs input.** Revise round 1 (pr feedback 1) is built. 111 of 124 tasks are ticked; 35 of those were ticked this round (T112 in the continuation run, with each quickstart failure named). The 13 still open each wait on a named decision or a contract gap (section 3), not on more building. The test run has exactly the five failures that pr feedback 1 item D allows. Build, lint and type-check are clean. This replaces the build round 5 and 6 pack. A continuation run re-ran every check against the uncommitted working tree after the round's builder was cut off; the results are unchanged and every code hash below was re-taken (**Observed**, 2026-12-04). A second continuation run checked each open task again, found none buildable without a decision, changed no code, and re-ran every check with the same results (notes, "Second continuation run").

## 1. What you are approving

The code and tests of F-006 as they stand after revise round 1. Nothing is committed by the implementer; the coordinator committed checkpoints `6f23aa8` and `5cef9c2` during the round. Hashes are SHA-256, first 12 characters (**Observed**, `shasum -a 256`, 2026-12-04).

| File | What | SHA-256 |
|---|---|---|
| `services/bff/src/access/access-controlled-records.ts` | Split into seven files of at most 164 lines; now 77 lines | d2bdb2b265a9 |
| `services/bff/src/access/access-reads.ts` (new) | Read, list, search (T118 logging), counts, change feed | af89b79f6eb4 |
| `services/bff/src/access/access-logging-steps.ts` (new) | Logged reads, `refusal=` on a partial export, create naming the new id | b468bdab4f19 |
| `services/bff/src/access/access-changes.ts`, `access-scope-change.ts`, `access-request.ts`, `record-facts.ts`, `access-log-view.ts` (new) | The rest of the split | f156c31922e5, 9189c723e432, b3fcfca7e846, e67e1a3448ec, 00dab1999774 |
| `services/bff/src/access/access-log-query.ts`, `access-log-gaps.ts` (new) | Log reading (T080–T089) | 20d722a06624, ea11fc3a79d4 |
| `services/bff/src/server.ts` | Log, export and scope-change routes; Idempotency-Key | 4d41817aa69d |
| `services/bff/src/api/idempotent-replies.ts` (new) | 24-hour replay; retry problems are not kept | 3b210011476a |
| `connectors/record-store/mapping.ts` | Log filter and row mapping moved here (T-MAP-01) | 3ab1edb9bb9f |
| `specs/006-access-model/tasks.md` | Ticks only | 70981c858570 |
| `specs/006-access-model/implementation-notes.md` | "How to read this change" (T114), "Revise round 1", both continuation runs | 060b97391b4c |
| `specs/006-access-model/change-requests.md` (new) | CR-F006-01, 02, 03 | ffa424c5e6a1 |
| `specs/006-access-model/data-model.md`, `contracts/access-bff.openapi.yaml` | Detail key `refusal` (item 9); re-approve here | f772d6df5770, f9d8412f72ae |
| `specs/006-access-model/contracts/access-answer-key.schema.json` | packVersion 2.4.0 (T035); re-approve here | 3e192ffc3b8e |
| `specs/006-access-model/traceability.md` | Regenerated | ebf4c5a3d424 |

These were also added or changed (the full list is in the notes, "Revise round 1"):
- the records mock (scope change, log list, settings copy, owning team);
- the connector (`changeScopeAndSensitivity`, `listAccessLogEntries`);
- the export and CSV files;
- `scripts/access/check-platform-match.ts` (`npm run check:access-platform`);
- the started-backend wiring (T120);
- F-004/F-010 profile schemas 1.2.0 (item C);
- the directory config (item A);
- the docs for T104.

## 2. Summary in five lines

1. All of Story 4 (the log) is now built: reading, export, receipts and gaps. Search logs its hits (T118). A partial export names the refused part with `refusal=`. A create names the new id once it exists.
2. Story 5 is built: pack 2.4.0 comes from `npm run generate` (T035), and the records mock judges role rights (T046).
3. The scope change works end to end through its route, the connector and the mock (T064, T077, T078). Only the Document `moveStatus` part is open, because no contract carries it.
4. A started backend serves every F-006 route (T120). Changes need an Idempotency-Key and replay for 24 hours.
5. Checks (**Observed**): build, lint, type-check, residency and Graph scopes pass. Tests: 4,389 run, 5 fail, and these are exactly the allowed five. Traceability lists two ids carried by other features. The scan was not run because no command exists.

## 3. Trace coverage and open tasks

`check_traceability.py --feature 006 --stage implement` → FAILED on BRU-003 (P-02) and FS-ACC-06 (F-019), both carried by other features (T111). That is down from six (**Observed**).

| Open task | Waiting on |
|---|---|
| T066, T076, T085, T088 | CR-F006-01 restore source (decision 6) |
| T067 | Impact totals in the answer key (decision 10) |
| T068, T074, T075 | `moveStatus` contract gap (decision 9) |
| T093, T098 | CR-F006-02 and F-005's description tests (decisions 7, 11) |
| T106 | Four rows pass only in part (restore, `moveStatus`, impact totals, 21 pack canaries no route serves) |
| T111 | `ust_support_admin` fixtures (decision 4). Its web-app check passes: no `apps/` change against the merged base |
| T121 | Alignment after CR-F006-02 |

T112 is ticked: every quickstart step ran or is marked not run, and each failure is named (notes, "Continuation run"). `npm ci` was not run. `start:local` fails on the GEN-009 record. `npm run probe` gives `result=incomplete`, because a standalone run registers no hub door adapter. Its `door=`/`requestId=` expectation is proved by T-EVT-02 instead.

## 4. Review results

The pr feedback 1 points:
- Every merge resolution, items A–D and items 1–9 are each answered in the notes. Four have a **Reviewer note** where the build differs from the feedback's wording:
  - A: single-role accounts, no `alsoInGroups`;
  - C: fixtures stay at 1.1.0;
  - item 3: one search entry per table;
  - item 9: a create writes two entries.
- **Needs input** on CR-F006-03 condition 2 (decision 8).

The implement self-check found and fixed these:
- a vendor column name outside `mapping.ts`;
- two import cycles;
- the change feed returning no rows;
- a refusal that threw when the event sender failed;
- the log write losing the request id;
- a settings change while the log is down had no test, so T-LOG-07 was added.

No Critical or High finding is known to be open.

## 5. Decisions needed (T124 list, from the notes)

| # | Decision | Proposal | Decides |
|---|---|---|---|
| 1 | Text hashed for `oldValueHash`/`newValueHash` | SHA-256 of `JSON.stringify` | Security lead |
| 2 | 422 incomplete settings not logged as a refusal | Keep | Compliance owner |
| 3 | 404 (not 403) for change/delete of a log entry | Keep | Architect |
| 4 | `ust_support_admin` in two refusal fixtures | Keep | Tech lead |
| 5 | ADR-001 to ADR-006 still "proposed" | Accept at this gate | Architect, security lead, tech lead |
| 6 | CR-F006-01 AM-16 restore source | Option (b), hub table with an ADR | Product owner, architect |
| 7 | CR-F006-02 RS-14 id | F-006 rules take the next free ids | Architect |
| 8 | CR-F006-03 condition 2 reading | "Unchanged since the tasks gate" | F-005 and F-048 owner |
| 9 | `moveStatus` contract gap | Derive in the BFF from the held-move table | Architect |
| 10 | Impact totals in the answer key | Add `impactTotals` (G3 CR) | Tech lead |
| 11 | `MOCK_VERSION` 1.1.0 and rule list | Change F-005's two tests with T121 | F-005 owner, architect |
| 12 | A create writes two entries | Keep two | Compliance owner |
| 13 | Search writes one entry per table | Keep | Compliance owner |
| 14 | Search `nextCursor` may hint at hidden records | Drop it when the page dropped a hit | Security lead |
| 15 | Scope-change conflict writes `failed`, not `refused` | Keep `failed` | Compliance owner |
| 16 | Unseen old level: 404 (contract) vs 403 (T-SCH-02) | Follow the contract | Architect |
| 17 | Sandbox on-behalf-of signature change | ADR and G3 CR before sandbox | Architect |
| 18 | Answer-key scripted events EV-008, EV-011, export | Correct the generator next round | Tech lead |
| 19 | Overlay `AccessLogEntryRow` cannot validate a stored row | Add the two store columns | Architect |
| 20 | Split entry re-held in full after a partial write (**Inferred**) | Hold only unwritten parts; add a test | Tech lead |
| 21 | Records mock reads settings once from the seed (**Inferred**) | Re-read per run reset | Tech lead |
| 22 | Background adapter imports BFF modules | Move to `packages/` | Architect |

## 6. Changes since last approval

`tasks.md` changed only by ticks (**Observed**: `git diff b8c547b --word-diff=porcelain` shows 35 `[ ]` → `[X]` and nothing else). `check_gate.py --feature 006 --gate G4` exits 1 (**Observed** at the start of the round):
- G3 is STALE for the plan documents listed for re-approval at this gate, plus `contracts/access-answer-key.schema.json`;
- G4 is STALE for Phase 10.

The run carried on under AGENTS.md "Stale approvals during implement and converge". A person re-approves G3 and G4 at this gate.

## 7. Checks run in this session (all **Observed**, after the last code change)

| Check | Result |
|---|---|
| `npm run build` | Pass |
| `npm test` | 4,389 tests: 4,369 passed, 5 failed, 11 skipped, 4 todo. The 5 are exactly the allowed five, each failing only on the missing GEN-009 seed review record: `records-seed-version`, `records-offline`, `local-start-simulation` ×2, `local-start-f008` |
| `npm run lint` | Pass |
| `npm run type-check` | Pass |
| Security scan | Not run: no command in `package.json`; carried to G7 (item 8) |
| `check_residency.py` | Pass (12 location warnings, none added) |
| `check_graph_scopes.py` | Pass |
| `check_traceability.py` | ✘: BRU-003, FS-ACC-06 (carried by others) |
| `npm run generate` re-run | Byte-identical; `npm run validate` passed |
| `npm run check:access-platform -- --mode simulated` | No difference; sandbox not run |
| `npm run probe` | Exit 1, `result=incomplete`: hub doors `not-tested` (`door-not-present`, standalone run); `documentDoors=pass` |

Mode: simulated only. No access rule is proven until a person runs sandbox mode (T107 hand-off, NFR-INT-11).

## 8. Agent self-check

- No commit, push, branch or PR by the implementer. No human-owned file was edited.
- No dependency was added.
- Delegation (G09): six foreground implementer agents, run one after another. Their claims were verified by reading the code and by the implementer's own full run.
- Fail-first: each new test this round failed first, except the gaps listed under "P10 gaps" in the notes (T117), which are listed as gaps, not passes.
- Stop events: one agent stopped on the stale gate. It was resumed with evidence that the AGENTS.md exception applies. Injection suspects: none.

## 9. Recommendation (the agent's, not a decision)

Do not pass G5 yet. First:
1. Write the GEN-009 seed review record.
2. Decide items 6–11 (the restore source, the RS-14 id, CR-F006-03 condition 2, `moveStatus`, impact totals, the description tests).
3. Re-approve the stale G3 documents and G4.

After that, one short implement round closes the 13 open tasks.

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/006-access-model/review/pr-feedback-1.md` | pr feedback 1 | 28b6fa17a4e4 |
| `specs/006-access-model/spec.md` | G2-approved | 96fd3dc3aafd |
| `specs/006-access-model/plan.md` | G3 | 8a189013054f |
| `specs/006-access-model/tasks.md` | ticks added | 70981c858570 |
| `specs/006-access-model/implementation-notes.md` | revise round 1, both continuation runs | 060b97391b4c |
| `.specify/memory/constitution.md` | 1.2.0 | 37cd950b5362 |
| `governance/approvals/006-access-model/G4.yaml` | build-round approval | not hashed (human-owned, read only) |
