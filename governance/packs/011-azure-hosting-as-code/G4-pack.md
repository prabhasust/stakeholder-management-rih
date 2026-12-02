# G4 pack — 011-azure-hosting-as-code — prepared by agent for human review

**Ready for review.** `analysis.md` reports `Critical Issues Count: 0`. Tasks gate feedback 1 is applied in place.

## 1. What you are approving

Hashes taken with `shasum -a 256` (Observed).

| File | SHA-256 |
|---|---|
| `specs/011-azure-hosting-as-code/tasks.md` | `166b462f8a13ed092d15acd3bf01d8b192fef0ff56bf22ae64851ed07e0e6538` |
| `specs/011-azure-hosting-as-code/plan.md` (G3-approved, unchanged) | `8aff682d212a9ef62d4a7f0eac8df96ec4efee98e48a94e9eca72d463ddfffe6` |
| `specs/011-azure-hosting-as-code/spec.md` (approved at G3, unchanged) | `9847645c67e248e027eb99531abf740817320fa87b35928605c2e04df020d8b6` |

Take the `tasks.md` hash again with `check_gate.py --hash` when you approve.

## 2. Summary in five lines

1. 79 tasks in 7 phases: Setup (3), Foundational (9), US1 profile check (14), US2 describe step (13), US3 hosting rules (22), US4 proposed UST profile (6), Polish (12).
2. Every FR and SC (35 of 35) has at least one task. Test tasks come before code (TS-01 to TS-47).
3. The validator (T010) now implements the full ADR-004 keyword subset, and T006 tests each keyword.
4. Region reasons come from the region rule alone (T010, T013, T020): exactly one reason per bad region field.
5. No task writes a human-owned file or `environments/`, and none applies, deploys or signs in.

## 3. Trace coverage

**Observed:** the Coverage table in `tasks.md` and `analysis.md` map every FR-001 to FR-027 and SC-001 to SC-008 to tasks. No task is unmapped. **Not run in this stage:** `check_traceability.py`.

## 4. Changes since the last pack (feedback 1)

- T010, T006: full ADR-004 keyword list; a case per keyword; `retentionDays` 29, 731, 30, 730 and a *client* profile with no retention.
- T010, T013, T020: region reasons from the region rule alone; exactly one reason per bad region field.
- T005: `SharedAccessSignature=` and `Pwd=`.
- T068, T072, T073: [P] removed; "Parallel examples" corrected.
- T063: reworded as a guard test.
- T065, T067, "Notes for the implementer": only the preview (S-01) catches a registry size that cannot take a private route; no new rule.
- T067: S-01 confirms the tag exemption list. T077: certificate-expiry alerting for the deployment feature.
- T070: ADR-001 to ADR-006 recorded as Accepted, citing `review/tasks-feedback-1.md`.
- Notes: split of `hosting-parameters.test.ts`; the `docs/` paths; the guard test.

The task count (79) and the Coverage table are unchanged.

## 5. Review results

`analysis.md` (also `analysis-report.md`): 0 critical, 0 high, 0 medium open. L5 (spec status line) is a person's or the tooling's to update.

## 6. Assumptions and open questions

None. Carried: FUP-01 to FUP-03 and unit prices (PD-01); none blocks G4.

## 7. Agent self-check

- `spec.md` and `plan.md` not modified. No approval record written, no human-owned file edited, no sign-in, nothing applied.
- Not run: build, test, lint, type-check, scan (no code in this stage).
- Injection suspects: none.

Waiting for human decision on G4.
