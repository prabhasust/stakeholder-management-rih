Ready for review

# G2 pack — F-045 Policy and Consultation Watch — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/045-policy-and-consultation-watch/spec.md` | `2310fc171562a0dd9ed0643d781f05e24f2a852cd6cf054277bf494f89c03a7e` |
| `specs/045-policy-and-consultation-watch/checklists/requirements.md` | `3280c67c438e28f2f491b7af432e5be2b7cd1456aa7a3c2c16f9e1e38354815b` |
| `specs/045-policy-and-consultation-watch/clarifications-pending.md` | `919130b1514276e6eda3cbfc962c9817f11c6d223fdce1b063da814a8eda6927` |
| `.specify/feature.json` | `72f8bf8bda5dcc745853b56503973cbaab46330d8eea048ae656ee9afad95f9e` |

Hashes of the files as left after spec feedback 1, from `sha256sum` (**Observed**, 2026-12-18). `check_gate.py --hash` was not run in this round.

## 2. Summary in five lines

- F-045 brings FS-R2-19 into the pilot build. Policy items and open consultations from approved public sources are listed in a watch list, with each consultation's closing date, questions and paper link (US1, FR-001 to FR-005).
- A fixed rule, not AI, suggests linking an item to the people of its publishing organisation and to their Open issues. Suggestions are worked out for the viewing user, with that user's own access, when they open the item; nothing with no user present reads people or issues (spec feedback 1, ruling 1). Accepted suggestions become links; rejected ones are remembered and hidden from everyone. No re-check: later additions are linked by hand. Nothing is linked unless an S&E Lead or Data Steward accepts. Linked items show on the issue and person pages (US2, FR-006 to FR-009; IT-52).
- A receipt for a submission lodged by hand can be recorded on a consultation, and its status is read through CON-16. The hub never lodges anything (US3, FR-010, FR-011; IT-127).
- Faults (throttled, slow, down, duplicate, bad data) lose and double nothing. Only approved sources are read, and live is refused (US4, FR-012, FR-013). Showcase step 14 is playable (FR-017).
- The pack generator and answer key are extended for 14 named cases, never by hand (US5, FR-018 to FR-022). Out of scope: lodging at a portal; live use; the FS-R2-05 tracker (OI-01); FS-R3-03.

## 3. Trace coverage

**Observed** from the spec's coverage table: every ID that FS-R2-19, CON-15, CON-16, SIM 5.4, SIM 5.5, IT-52, IT-53, IT-71 to IT-73, IT-127, SIM §8 step 14, SYN beat B4 and SYN 12.1 row 14 trace to has a row.

- Each covered ID names a requirement and an acceptance scenario.
- **Covered in part**:
  - CON-16 / SYS-023: consultations are read by CON-15 under F-037 Decision Q1 (OI-02).
  - IT-53: the due-date tracking belongs to FS-R2-05 (OI-01).
  - SYN content type 13: drafts are OI-05.
- **Out of scope, with carrier**:
  - SIM 5.4 directory row: F-044.
  - SYN-SEED-06: F-019.
  - FS-R2-05: no carrier (OI-01).
  - FS-R3-03: Release 3.
  - NFR-INT-02: approval before live.

## 4. Review results

- No independent review has run yet. **Recommendation**: a `reviewer` pass (E-series for specify) before the decision.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 22 lines marked `(assumed - pending review)`, covering questions Q1 to Q5.
- **Observed**: the quality checklist passes on iteration 2. Iteration 1 found 4 gaps and fixed them (see `checklists/requirements.md` notes).

## 5. Assumptions and open questions

`assumed=5 open=0`. Every default below was applied by the agent; none is a person's decision.

| Question | Default applied | Why | If the person picks another option |
|---|---|---|---|
| Q1 CON-16's use | Record a receipt for a submission lodged by hand; show the status read through CON-16; no tracker | Meets the brief and SIM 5.5 with read-only use | B: drop US3 and change the brief. C: F-037 rework. D: adds FS-R2-05 scope |
| Q2 Suggestion source | Fixed organisation rule; no AI | No AI; testable; closest to baseline | B (AI): AI flag Yes; E09, NFR-AI-11, NFR-AI-12 and D12 before G3 |
| Q3 Scope of watch items | Per-source setting (Network, General in simulation); links within the item's scope | Most restrictive; FS-ACC-03 | B: everyone sees the watch list. C: one copy per scope |
| Q4 Who acts | S&E Lead and Data Steward; issue links also need update rights on the issue | Restrictive; main user can act | Wider or narrower role set; answer-key cases change |
| Q5 Read interval | A setting, **Proposal** once a day; `tick` runs it now | Cheap to change | Only the setting's value |

Open items for people:

- **OI-02 (due before this feature's plan)**: Catalogue v2.7.0 SYS-023 `purpose`, SIM v1.5 §3.2 row CON-16 and the F-045 roadmap brief say CON-16 reads consultations. F-037 Decision Q1 says CON-15 does, and F-037 built it that way. This spec applies the decision. The texts need updating by their owners (product owner, Catalogue owner).
- **OI-F045-SVC (due before the plan gate; the plan gate will not pass while open)**: list the F-045 watch read as a third no-user service use of SYS-006, limited to storing public watch items and receipt status. Owners: Catalogue owner and security lead. The spec says "not yet listed".
- **OI-F045-SRC**: approval of real sources. Until it exists, only the feeds mock and the portal mock may be on the approved source list. Owner: the client (SIM Q7).
- **OI-04 (added point)**: the Catalogue's SYS-023 `data_classes` is `["public"]` only, yet the receipt status is `general` (F-037 Q3). No decision made here.
- **OI-01**: FS-R2-05 has no carrier. A roadmap question for the product owner.
- **OI-04**: the basis for classing the receipt identifier as `public`. A compliance-owner point, carried from F-037.
- **Proposals for the product owner**: the behaviours marked Proposal (P-01) and SC-008's 2 minutes. The glossary owner is asked to add the new terms (P-02). The privacy-impact run is a named item for the plan gate (P-03).
- **For the compliance owner**: whether REG-001, 002, 003, 004, 009 and 010 apply. REG-004 is listed because of rule-made suggestions about people.

## 6. Changes since last approval

Spec feedback 1 (rejected by the coordinator under DLG-001) was applied. Rulings 1 to 5: per-viewer suggestions and the no-user read's least permission (FR-001, FR-006, FR-007, FR-014, Actors and access, SYS-006 row, US2-9, US2-10); two mocks only on the source list (FR-013, US4-10); no re-check (US2-10, edge case); receipt identifier rule `^RCPT-[A-Z0-9]{8}$` and the "Submission:" label (FR-010, US3-1, US3-6); Q1 to Q5 stand. FR-018 and FR-022 gained the answer-key cases for these. See `review/impact.md`.

## 7. Agent self-check

- **Gate check**: `check_gate.py --gate G0 --gate G1` passed, and `--baseline` passed (**Observed**). Waiver WVR-001 was noted in the output.
- **Rules followed**:
  - No human-owned file was edited.
  - No agent context file was updated (skipped by rule).
  - No technology choice is made in the requirements.
  - Every FR and NFR carries `(src: …)`.
- **The specify list in `prompts/author-self-check.md` was applied**:
  - Coverage table complete.
  - Numbers restated: T+21 days, T−8 months, 10-second delay, HTTP 429, 5%, 10/40/150.
  - Every requirement has a scenario.
  - Touchpoints named by SYS and CON IDs.
  - AI flag true (No, with its reason).
  - Facts and assumptions separate.
  - Defaults in `clarifications-pending.md`.
  - The BASELINE-MANIFEST decisions are applied (2 and 4).
- **Stop events**: none.
- **INJECTION-SUSPECT**: none.

## 8. Recommendation (agent's recommendation, not a decision)

1. Decide Q1 to Q5. The defaults are recommended.
2. Have OI-02 closed by change request before `/speckit-plan`.
3. Run an independent spec review.
4. Then approve G2.

Waiting for human decision on G2.
