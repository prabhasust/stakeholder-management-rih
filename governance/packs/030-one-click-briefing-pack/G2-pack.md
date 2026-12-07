Needs input

# G2 pack — F-030 One-click briefing pack — prepared by agent for human review

Addressed to the product owner. Q3 and A-04 and A-07 also go to the compliance owner. One person signs under waiver WVR-001. Revision 1 was written at the specify stage on 2026-12-08 with no person available.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/030-one-click-briefing-pack/spec.md` | `7f28aa51fff417ad4f996be0bd389ab6652f0ab25b9b06fd179f6427facc4985` |
| `specs/030-one-click-briefing-pack/checklists/requirements.md` | `a773daec5d237f1d3cca9f505a9b00380b6b3aa7c0165e296049da97f5832fff` |
| `specs/030-one-click-briefing-pack/clarifications-pending.md` | `b0bbdb183817f829792b2c88172ebb233c47daa3005da73ef691a0b507a71bc0` |
| `.specify/feature.json` | `3fa6cf20846da155ead7cc7b80082c1cb5aaceaafa23fc0593b64a8b4d723f3b` |

The hashes come from `check_gate.py --hash`, taken after the last edit to each file.

## 2. Summary in five lines

- People can select **Brief me** on a person, an organisation or an issue, or on an upcoming meeting in their own calendar (opt-in only). They get a pack with seven sections and then "Points to note", with defaults of the last 6 months and all roles. The spec has 8 user stories, 32 FRs, 4 NFRs and 13 success criteria.
- Every line has a source link. Lines taken from records are marked "From records". Lines the AI wrote stay "AI draft" until a person confirms, edits or removes them, and each of those actions is logged in the AI Suggestion log.
- A pack is saved, and can be exported to Word or PDF, only after it is marked Reviewed (manifest decision 1). Only its maker can open it, and each source is checked again every time it is opened. An export is a download only: it is logged, marked SIMULATED DATA and sent nowhere.
- The pack shows only what the user may open. It never shows a canary, a hidden-field value or an opinion about a person, and it joins the ring-fencing pack and the Retail-side probe. When AI is off or down, the record lines still work.
- The screen follows the owner's §12.2 briefing pattern without the Release 2 message guard. The pack generator is extended with briefing subjects, an upcoming meeting at T+3 days and every Points to note case, each with answer-key entries.

## 3. Trace coverage

**Inferred** (read while writing, not checked by script): every FS §6.14 ID, and every ID the spec cites, has a row in the spec's coverage table.

| Status | IDs |
|---|---|
| Covered | FS-BRF-01 to FS-BRF-07 (FS-BRF-04 simulated); FS §8.6; FS §9.3, §9.4 S1, S4, S5, S15, S20, §9.5, §9.7; FS-POS-06; FS-AIG-01 to 06 (briefings); BRU-03, 04, 06, 12, 14; D2, D5, D12, D14, D20; NFR-AI-01, 04, 05, 06, 08, 13; NFR-AVL-10; NFR-PRV-03; NFR-RF-01, 04; NFR-SEC-L01, D05; NFR-UX-01, 03 to 07, 09, 10; NFR-INT-02, 06, 09, 11; NFR-ARC-01; IT-19, 47, 123; SIM-PRN-08; SYN-KEY-01, 04, 06; SYN-SEED-01, 04, 06; SYN-GEN-04, CHK-19; SYN §6.1 A8, §9.4, §12.1 step 10 |
| Covered in part | FS §11 (timing measured in the end-to-end pass); NFR-PERF-06 (same); NFR-AI-10 (OI-05); NFR-UX-02; IT-17, 30, 32, 34, 35, 37, 127 (sandbox or F-036 for evidence) |
| Out of scope (carried by) | FS-R2-21 message guard and FS-R2-15 (Release 2); FS O21 (client, OI-01); NFR-AI-07 and IT-38 (sandbox, F-036); NFR-AI-09 (F-034); NFR-AI-11, 12 (a person); SYN §9.2's 20 packs (Pilot pack, OI-07); roadmap X4, X7, X14 (proposals) |
| Applied | Manifest decisions 1, 2, 4, 5; the owner's standing speed-test rule (7 Dec 2026) |

## 4. Review results

- **Not run**: the independent spec review (E-review) and the traceability script.
- **Observed**: `check_gate.py --gate G1` (which includes G0) and `--baseline` passed on 2026-12-08.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 28 "(assumed - pending review)" mentions, which cover Q1 to Q6. `clarifications-pending.md` ends with `assumed=6 open=0`.
- **Observed**: the requirements checklist has 16 of 16 items ticked after one fix (FR-026 had no scenario, so Story 1 scenario 8 was added).
- **Observed**: in pack 2.10.0, the records seed holds no briefing pack. Its 12 assessments are all "steady". The calendar seed holds one event, at T, so there is no upcoming meeting. The `srih_briefingpack` and `srih_briefingsource` tables already exist (F-005). The register's "Brief me" link points to F-030.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1: Brief me for an invite in the hub (Briefings page, Home tile), own calendar, opt-in only | Product owner | Assumed, pending review |
| Q2: saved and exportable only once Reviewed; nothing kept before that | Product owner | Assumed, pending review (applies manifest decision 1; FS O21 stays with the client) |
| Q3: only the maker can open a saved pack; each line's sources are checked again on every open | Product owner, compliance owner | Assumed, pending review |
| Q4: export is a download only, the hub keeps no copy, the export link stays empty | Product owner | Assumed, pending review |
| Q5: the owner's §12.2 pattern without the message-guard comparison (FS-R2-21) | Product owner | Assumed, pending review |
| Q6: time frame choices from 6 weeks to 24 months, role filter by link role; current-state sections are never narrowed | Product owner | Assumed, pending review |
| A-01 to A-11 (reused features, issue page from F-022, opt-in setting, pack scope and sensitivity, invite body not read, AI line editing, no hidden fields even for the profile holder, small-screen layout, a new pack each time, which meetings are listed, section contents) | As in the spec | G2 or G3 |
| P-01 (14-day meeting list), P-02 (FR-030 minimums) | Product owner | G3 |
| OI-02: a briefing request may be a new operation on F-019's route, connector and mock, which needs an ADR and a G3 change request | Tech lead, architect | G3 |
| OI-03: sandbox runs are blocked until the on-behalf-of exchange, the permission entry, the processing location and the spend cap exist | Product owner, security lead, cost owner | Before any sandbox run |
| OI-04: FS O8 (unverified records); OI-06: REG-006 and REG-007; OI-07: the Pilot pack's 20 packs; OI-08: glossary; OI-09: NFR-AI-11/12; OI-10: §12.2 is on the F-051 branch only | As in the spec | As in the spec |

## 6. Changes since last approval

None. This is the first G2 pack for F-030.

## 7. Agent self-check

- I worked as B02 under A1, A4 and A6. I wrote only the feature folder, `.specify/feature.json` and this pack, and edited no human-owned file. No update to an agent context file was needed.
- The `before_specify` hook (`speckit.govgates.check`) ran and passed. The `after_specify` hook (`speckit.govgates.pack`) produced this pack.
- I applied the specify list in `prompts/author-self-check.md`:
  - every claimed ID has a coverage row;
  - the numbers are restated (6 months, all roles, 2 minutes and 90%, 5 minutes, 22 months, T+3 days, 768 and 1200 px, 1440 × 900 and 390 × 844);
  - the touchpoints use catalogue IDs;
  - the AI flag is Yes and names its assessments;
  - every question has a default in `clarifications-pending.md`;
  - the manifest decisions are applied;
  - this pack's hashes and counts match the files as I left them.
- Design system §12.2 was read from git commit `12791d7` (branch `sdd/F-051`), inside this checkout's repository. I did not read anything from the main checkout.
- Stop events: none.
- INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's recommendation, not a decision)

Confirm or change Q1 to Q6. Q2 and Q5 matter most:
- Q2 decides whether a person can save or export an unreviewed AI draft.
- Q5 decides whether the message guard from the owner's concept screen is brought forward from Release 2.

Then approve G2. If you want an independent spec review first, ask for one; F-030's risk is medium in `features.yml`.

Waiting for human decision on G2.
