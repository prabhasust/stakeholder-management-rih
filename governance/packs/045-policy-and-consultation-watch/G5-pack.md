# G5 pack — 045-policy-and-consultation-watch — prepared by agent for human review

**Blocked.** The build is partial (68 of 113 tasks ticked), and one change made earlier in this feature breaks many tests in other features. A person must rule on it before G5 can pass.

## 1. What you are reviewing

Phases 1 to 5 are built: setup, foundation, the answer key and pack, the list and item screens, suggestions and links (backend and web), and the linked-items section on the issue and person pages. In Phase 6 only the receipt reader and its unit test (T068) exist. Nothing calls the reader yet, and `recordReceipt` still answers 501.

Read `specs/045-policy-and-consultation-watch/implementation-notes.md`, section "How to read this change", first.

## 2. Findings that need a person

| ID | What | Evidence | Options |
|---|---|---|---|
| B1 | **The navigation item added at T049 breaks the F-010 environment profile.** The profile schema allows exactly 19 navigation rows (`specs/010-web-app-shell/contracts/environment-profile.schema.json`, `minItems` and `maxItems` 19). The profile fixtures now hold 20, so the profile loader refuses them: "shell.navigation … must NOT have more than 19 items". | **Observed:** `npx vitest run services/bff/src/config/environment-profile.test.ts` gives 17 failures with that message. `npx vitest run --changed main` gave 552 failed files and 472 failed tests of 1174 files. I did not sort them one by one; I have not shown that all of them come from B1. | Raise the schema to 20, as F-033, F-035 and F-034 did by change request, and update the loader, build and test counts that say 19. The plan lists no change request for that schema, so I did not edit another feature's approved contract. Or drop the fixture row. A person decides. |
| B2 | T035 is open: the GEN-035 identity review record, six moved hashes in `messaging-seed.test.ts`, the `f009-pack.test.ts` review id, and the `f022-store-budgets` ruling. | `implementation-notes.md` | A person writes the records and rules. |
| B3 | T060 is open, and the budget cases of T058 fail. The plan's store-request budgets (T-SPEED-02, T-SPEED-05) cannot be met through F-006 reads: list 12 against 10; item 17 against 8 to 11; accept 31 against 13; link 22 against 6. | **Observed** in `tests/integration/policy-watch/store-budgets.test.ts`. | The product owner rules on the budgets (DEC-F022-BUDGETS). I did not raise them. |

## 3. Tasks

- Ticked this run: T052 to T059, T061 to T068 (plus T112 earlier).
- Open and blocked: T035, T060.
- Not started: T069 to T111 and T113. T076 is built in part (`receipt-reader.ts`) and stays unticked until T072 proves the call cap.

## 4. Checks run (Observed, this session)

| Check | Result |
|---|---|
| build (`npm run build`) | passes |
| lint (`npm run lint`) | passes |
| type check (`npm run type-check`) | only the two errors that existed before this feature (`tests/system/record-cursor.test.ts`, `apps/web/src/__probe/type-error.tsx`) |
| `check_residency.py` | passes (12 unrecorded locations, existing) |
| `check_graph_scopes.py` | passes |
| `npx vitest run apps/web/src/features/issues apps/web/src/features/policy-watch apps/web/src/features/shell` | 100 passed |
| the US2 backend integration files | 78 passed, 2 skipped (last run earlier this session) |
| `npx vitest run --changed main` | **fails**: 552 of 1174 files failed (see B1) |
| security scan | not run: the repository has no scan command |
| full `npm test`, browser specs | not run (T108) |

## 5. Risks carried

- Until B1 is ruled on, the changed-tests set cannot be trusted as a signal for other features.
- The receipt, source-proof, read-job, start-path, probe and showcase work is not built. G5 should not be approved as a whole feature.

## 6. Human gate

A person reviews this pack and approves or rejects G5. The agent does not approve, merge or mark the gate passed.

## Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/045-policy-and-consultation-watch/tasks.md` | as left | not computed |
| `specs/045-policy-and-consultation-watch/implementation-notes.md` | as left | not computed |
