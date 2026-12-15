# Independent review: plan gate

Pass: 1
Feature: 030-one-click-briefing-pack. Reviewed against E02 (architecture plan) and E03 (security threat), plus the plan items of `prompts/author-self-check.md`.

Blocking findings: 1

## First item: the spec at this gate
`spec.md` hashes to `9d5442aed7e6`, which is what `governance/approvals/030-one-click-briefing-pack/G2.yaml` records (full hash matches). The plan says it did not change the spec. **Observed**: the hash matches, and `git status` shows no change to `spec.md`. G2 is not stale. I relied on the G2 record, and did not run the check for G3.

## Blocking
- `data-model.md` §6 and `contracts/briefing-bff.openapi.yaml` (`Seal`, `maxLength: 65536`) against `architecture/ADR-F030-01-pack-seal.md` line 12 and `research.md` R-15 (line 232):
  - The seal is limited to 65,536 characters. The ADR says that holds "about 2,000 lines". That is about 32 characters a line.
  - Each seal line carries a 16-character `lineId`, a 64-character hex SHA-256 digest and one 36-character uuid per source, and the whole payload is then base64url-encoded (about 4/3 larger). That is roughly 200 characters or more a line, so the limit holds only a few hundred lines.
  - The plan's own read caps allow far more (≤ 400 interactions, ≤ 200 artefacts per kind, ≤ 500 links, up to 200 citations per line, and `drawnOn` lists every record). The contract allows 2,000 lines per section.
  - Nothing says what happens when the seal would exceed the limit: generate would return a seal the contract forbids, or a seal the next request rejects with the 70,000-character body limit. No test in `test-strategy.md` covers an over-size seal.
  - The "very long pack" edge case is therefore undefined for the one control (FR-018) on which review and export depend.
  - Fix: do the arithmetic and state a real cap (lines per pack, citations per line, `drawnOn` size). Or shorten the digests (a truncated digest of 16 to 32 hex characters is enough for an HMAC-covered payload), or compress `drawnOn`, or set the seal limit from the caps. Then say what generate does at the cap (cut with the "shortened" wording, plus a notice) and add a test (T-SEAL-03). Align `Seal.maxLength`, the 70,000 and 600,000 body limits, and `Section.lines.maxItems`.

## Worth fixing
- Dangling reference: `plan.md` "Constraints" ("section caps (data-model §3)") and `threat-model.md` S-30-13 point to caps in `data-model.md` §3. §3 has only the 500-links cap (line 81). The other caps are in `research.md` R-15. Fix: put one table of caps in data-model §3 and point to it.
- Contract completeness (self-check "every operation complete"): `TooLarge` (413) is declared only on `exportBriefing`. CR-F030-07 sets body limits of 4,000, 70,000 and 600,000 for generate, action/review and export. The over-limit reply on `generateBriefing`, `actOnAiLine` and `markBriefingReviewed` is not declared. `actOnAiLine` does not say what happens for a `lineId` that is not in the seal (400 or 409?). Fix: declare 413 on those operations and name the `lineId` case.
- Contract parse and lint were **not run** at plan (plan P5, DEC-F030-14), and the plan says so honestly. I could not run them either (the permission was not granted in this session). By eye, the OpenAPI file is well formed and consistent with data-model §2 and §6: six operations, `additionalProperties: false` throughout, `x-data-class` on every schema, 401/403/429/503 on each operation. GTE-ARCH-03 stays **not run**. The first implement task must parse it, as DEC-F030-14 says.
- Pack version wording differs: `plan.md` Summary item 7 says "Pack 2.30.0 becomes the next free minor", DEC-F030-10 says "2.31.0 if the base is 2.30.0", and the Sources table has `pack.json` at 2.30.0. Make the Summary agree with DEC-F030-10.
- `ADR-F030-04` "Data: the row's class is `general`, references only". `sources` holds `table:id` references to records that can be more restricted than the target; that is why N1 exists. State that the class is general only because the N1 rule has already been applied, so the next reader does not drop N1.
- E-reviews: the plan lists E04, E07, E09, E12 and E14 as "not run". This review covers E02 and E03 only. The coordinator or a person should run the others, E09 and E12 first because this feature adds an AI operation and changes a connector and its mock, or the approver should accept that they run at G5.
- `OI-F030-03`: F-024's roadmap note says documents should be briefing sources, and the approved spec has none. The plan records it as open for the product owner. It is not a plan defect, but the approver should know a spec change is needed if documents are wanted.

## Assumed or interim defaults for the approver (approving G3 confirms these)
| Item | Default applied | Weakens a control? |
|---|---|---|
| DEC-F030-03 / G02-A | AI Suggestion rows written by F-020's service log writer, create only. This departs from FR-012's "written as the signed-in user"; OI-11's schema change is not needed. | No. It is more restrictive and matches constitution P6 and F-020's ADR-F020-05. The spec wording needs a later edit. |
| DEC-F030-04 / G02-B | Engager export refused, because F-006 grants `own-saved-view` (**Observed** `packages/access-model/role-rights.ts:67`). Story 5 scenario 6(b) is reported not met. | No. It is the more restrictive reading; the approver should know a spec scenario will not pass. |
| DEC-F030-06 | Story 2 (meetings) is built behind F-018's calendar switch, which ships off. | No. No calendar is read while the switch is off. |
| DEC-F030-09 | N1 rule: `isNoMoreRestricted` compares scope and level. | No. It fails closed on an unknown scope or level. |
| DEC-F030-11 | 14 days ahead, at most 50 meetings. | No. |
| DEC-F030-13 | Untagged PDF accepted for the MVP, with Word as the accessible format. Open. Due before G4. | Affects WCAG 2.1 AA (NFR-002) for one format; the owner decides. |
| DEC-F030-15 | 40 tasks or fewer at the tasks stage. | No. |

## Checked and found sound
- **E02 check 1, requirement map:** every FR-001 to FR-037 and NFR-001 to NFR-004 maps to a design element and a named test in `plan.md` "Requirement-to-design map". Three gaps are named, not hidden (Story 5 sc. 6(b), FS-BRF-07 for issues, positions and assessments, and Story 2 while the switch is off).
- **Checks 2 and 10, Constitution Check:** P1 to P21 each have a control, evidence and a status. Where no catalogue control exists, the table says so. Conditions and the one "not run" are stated rather than passed. The Simplicity check ties each addition to a requirement. No new package: ADR-F030-03 covers the in-house PDF writer.
- **Check 4, cost, run and rollback:** run cost is zero in this build with the reason given. The rollback is a single revert and lists what it removes. Support and monitoring are payload-free.
- **Checks 6 and 11, architecture views:** `docs/architecture/architecture.md` has the §1 paragraph, two §3 rows and a new §31 (containers, flows, rollback). I read §31's start and the §31.6 rollback heading but did not read every sequence.
- **Check 7, integrations:** each touchpoint names its connector, pattern, IA-01 row, mock and contract. No direct call (NFR-INT-06). No new Graph scope.
- **Check 9, location:** every component has a recorded location. SYS-009 is honestly "Not recorded", and sandbox is refused until it is recorded as Australia.
- **E03, threat model:** it covers each trust boundary (B1 to B4) and the new elements: the browser, the BFF module, the seal, CON-11, the record store and its log writer, the calendar, the files and the access log. Each STRIDE and LINDDUN row has a control and a pass/fail test. OWASP LLM items are covered and residual risks have owners.
- **E03 checks 3, 6, 7 and 8, service identities:** every record read, assistant call and calendar read is as the user. The only service identities are the F-020 log writer (create only, briefing rows only), F-006's access-log writer and F-008's outbox writer. The seal key is in BFF memory only. Authorisation is server-side on all six routes, with refusal tests (T-REV-01, T-EXP-03, T-SEAL-01, T-FENCE-*).
- **Plan, data model and contract agree** on routes, section ids (8), line states, notices, problem types, field names (`confirmedTexts`, `roleIds`, `drawnOn`) and limits (2,000 per line, 20,000 for a position body, 20 MB file), apart from the seal size above.
- **Needs-input items are surfaced, not decided:** G02-A and G02-B are reported in `review/G02-plan-conflicts.md` with the interim more restrictive in each case, and the plan names the owner.
- **Not claimed beyond evidence:** the plan does not mark GTE-ARCH-03 passed and states that simulated mode is early warning only (P18).
- **Human-owned files:** the run touched none other than the architecture document it is asked to update. `governance/**`, `prompts/**`, `AGENTS.md` and `CLAUDE.md` are untouched by `git status`.
