# G3 pack — 017-outlook-mail-and-calendar — prepared by agent for human review

**Ready for review.** Second G3 submission, after plan feedback 2 (`specs/017-outlook-mail-and-calendar/review/plan-feedback-2.md`, coordinator agent for the product owner, 2026-12-05). It applies both blocking fixes from `reviews/plan-review.md` (pass 1), all five worth-fixing items, and the four approver decisions. **The spec changed since G2, as decided** (section 6). G2 is stale by design: approving G3 re-approves the spec. **Contract lint (Spectral) was not run, and this session could not parse the contract files. P5 is not marked passed. The parse is the first task of the tasks stage (T-CTR-00, decision 3)** (section 7).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` (G2 + FR-004 ceiling, Story 1 s8, one heading) | `75e5dc642c22515f954bdca88867dbb470de01902b412caaf15dca4b9db3ab1c` |
| `specs/017-outlook-mail-and-calendar/plan.md` | `40a907c2a8dacc73e5fdfccc49a4eda5ef376181753550a8cf0b1acef3893b31` |
| `specs/017-outlook-mail-and-calendar/research.md` | `32b42343e4280d47ba4ed0f052a9b3a95ba72c80ca2631463aaee49515a032f3` |
| `specs/017-outlook-mail-and-calendar/data-model.md` | `187cf6ed1f49220277872271f6a07e59251a50d10897786439cf2985c9752dfe` |
| `specs/017-outlook-mail-and-calendar/quickstart.md` | `cc85330c655b93cb81c3351ce41d359bacf9e96354001f1f0f7243f6d26fb822` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml` (unchanged) | `d044a18a9da5856cedb564ef2174599f926bdadbbb549b8ca1a6147002cfef64` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml` (unchanged) | `3bd40b4ea40c14a5ee8137dacf9906ed36c6b275f2178141b4354e85ae66c784` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md` | `99539f60851a929a2f2d5d9e0d4ed92cdc70af6ac54714885c6d10496eb68b5c` |
| `specs/017-outlook-mail-and-calendar/contracts/mail-seed.schema.json` (unchanged) | `52cbcd2014c254e2704238defb75f98bc170b7177603fe673ec73c22beac4167` |
| `specs/017-outlook-mail-and-calendar/contracts/calendar-seed.schema.json` (unchanged) | `9266205d3816e2a29883efe44091c80b8bcdec48ddf2c70bc9be5a31de129d93` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-01-outlook-mocks-copy-graph-mail-and-calendar.md` (unchanged) | `1c2c26e2e05fe475dddbb07b166d6d7c11ef481ef2b91f834fc07b6f58bc52c3` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-02-dedicated-outlook-mocks-replace-generic-seeded-mocks.md` (unchanged) | `56bc65049139973f335a5153228262eb991e8961bdccfc05adeda10e1e597c15` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-03-stateless-calendar-connector-with-caller-held-state.md` | `49e85435d5fbadf885585921078285767ff32b912dd66f291fa025e95f9ce8e4` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-04-mail-and-calendar-owners-from-seeded-hub-users.md` (unchanged) | `4919885bf585d9e1839bb05355fdedb521e7365a3877ca284dbf52b91360380c` |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-02.md` (D11) | `9f209147d84f216014c3eb71682cdea3a86bb82c4308614fdda568370e599896` |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-03.md` (D11) | `bf0ced463bd64a2043bc6ff9badb9a0ffcc1210bfe40a3dd399f244e504f980d` |
| `specs/017-outlook-mail-and-calendar/mock-specifications/mail-mock.md` (D15, unchanged) | `2ecc168b9d3ce61e4015db06caf27db460a150dd3bda9c481af5f95918eac05f` |
| `specs/017-outlook-mail-and-calendar/mock-specifications/calendar-mock.md` (D15) | `0104e15a3f4b921fee97358efcb3e422aa89d95e5298c1322cf5eedb037c05e0` |
| `specs/017-outlook-mail-and-calendar/threat-model.md` (D04) | `dc3d82b45c62b85be11527534aaff76b180fa21e5961ee73ee31b81b5fe64aa8` |
| `specs/017-outlook-mail-and-calendar/privacy-assessment.md` (D12) | `da40644b659aa856de96ab09cecc73161c9296778792f82a05e33f67f07831c4` |
| `specs/017-outlook-mail-and-calendar/ring-fencing-residency.md` (D14, unchanged) | `209300b9bdc84a06e876ba587d2636d08bab7edb9f647c52f6cdd6080e63fa32` |
| `specs/017-outlook-mail-and-calendar/nfr-verification-plan.md` (D05, unchanged) | `19fd41eb85fc7809f6c42dfd704bf5bed2ae62d2cf9ed16f1c8941eb1b2aaa92` |
| `specs/017-outlook-mail-and-calendar/test-strategy.md` (D07) | `50c90c8fe5e4b784e551e554e8b297550a135bb83f6aecc95af62f928d155725` |
| `specs/017-outlook-mail-and-calendar/cost-model.md` (D13, unchanged) | `130a5f19493e755854eaaf852f8275477b08846ebd58a1a341b1dab2f92b0dc0` |
| `specs/017-outlook-mail-and-calendar/checklists/spec-changes.md` | `667d516d5b7179b7f2dbcfaf0e4c32e8c2033f2d3f650fe8775cf601591593c1` |
| `specs/017-outlook-mail-and-calendar/checklists/open-items.md` | `b008d4281aa68d813e51477798af7f68a1cee4a6ed813acf1bb0a107b583078a` |
| `specs/017-outlook-mail-and-calendar/checklists/requirements.md` (unchanged; 16 of 16 ticked) | `c5c8cc7d128ae3983d7209612484ed6e69442839074f8b71fbff0be120ace2ec` |
| `specs/017-outlook-mail-and-calendar/clarifications-pending.md` (unchanged) | `41d41c11f6a373a037e571bc9adedc92be3ebd914bbfc7ba37bdd7c717167bd9` |
| `specs/017-outlook-mail-and-calendar/review/replanning-items.md` | `0f16805def59074b7836f8aaf0db9bac747d1978d73b655fb454b2c5b17727d6` |
| `specs/017-outlook-mail-and-calendar/review/impact.md` | `a9910f8c7a59309e6af648de326cdbec89bf905104271953710defdbb5504d1f` |
| `docs/architecture/architecture.md` (§10: context, B5, S1, S3, S5, S6 updated) | `15092e73c2017c68aa713eb6067698bf032aa84e9e59fa993daa41c2ad750d9e` |

Hashes from `shasum -a 256` (**Observed**). Unchanged files are carried over from the first submission's `check_gate.py --hash` values.

## 2. Summary in five lines

1. CON-02 reads only the one message a user chose to save, and its file attachments, as that user on Graph `/me` paths. `readAttachment` calls `getMessage` first. It refuses attached items, links and anything above a 4 MiB ceiling (Proposal value) before any `getAttachment`. It has no list, search or send (Q1, Q4, DEC-F017-19).
2. CON-03 reads only the user's own events, and only with their token in their session (Q2). It skips private, confidential and personal events on every route. A deletion is passed as a reference only (DEC-F017-21). It keeps no state. `takeNotification` checks each entry of a body on its own, against a caller lookup per subscription (DEC-F017-22).
3. Two Graph-copying mocks run on loopback ports 3445 and 3446 and replace the generic `mock-SYS-002`/`mock-SYS-021` parts. The calendar mock posts multi-entry bodies when one change reaches several subscriptions (ADR-F017-01, ADR-F017-02).
4. The pack goes from 2.5.0 to 2.6.0, and all 25 seed files are re-derived. Owners come from a fixed cast-to-hub-user mapping (ADR-F017-04). 10 of the 20 `engager` users are opted in (DEC-F017-13, decided).
5. No new package, service identity, store, route, region or charge. The notification receiving route belongs to F-018.

## 3. Trace coverage

- FR-001 to FR-039, NFR-001 to NFR-004 and SC-001 to SC-013 each map to a design element and a named test. New tests: T-CTR-00, T-ATT-03, T-CHG-03, T-CHG-04. **Inferred** from reading the files.
- `check_traceability.py` not re-run: `tasks.md` does not exist yet. GTE-SPEC-02 is checked at G4.

## 4. Review results

- `reviews/plan-review.md` pass 1: 2 blocking, 5 worth fixing. Each is applied as plan feedback 2 decided it (section 6). No new review has been run on this submission. A builder does not arrange its own review.
- Ring-fencing findings RF-01, RF-02 and RF-03 are still open (`ring-fencing-residency.md` §4).

## 5. Decisions and open questions, with owners

| # | Item | Owner | By |
|---|---|---|---|
| 1 | **Spec re-approval**: FR-004 ceiling, Story 1 scenario 8 and the OI-F017-01 heading (`checklists/spec-changes.md`) | Product owner | This gate |
| 2 | **DEC-F017-19** ceiling value 4,194,304 bytes (Proposal; the principle is decided) | Architect | Before G5 |
| 3 | **DEC-F017-20** residual C-03 (the behaviour is decided) | Security lead | Before G5 |
| 4 | **DEC-F017-21** deletions bypass the privacy skip with a reference only. Also the reviewer note on SC-002 "in any part" | Security lead | Before G5 |
| 5 | **OI-01**: `Mail.Read` and `Calendars.Read` (delegated) are `proposed` | Security lead | Before any use outside simulated mode |
| 6 | **OI-03**: SYS-002 and SYS-021 residency not recorded | Architect (catalogue owner) | Before sandbox use |
| 7 | **OI-F017-03**: no on-behalf-of exchange (F-004) | F-004 owner; security lead | Before the first sandbox run |
| 8 | **OI-F017-02 / OI-09**: F-043 Story 3 scenario 3 loses its input. This stays with the catalogue owner (decided) | Catalogue owner | Before F-018's spec gate |
| 9 | **CR-F017-01**, **CR-F017-02**; new ports `MailPort` and `CalendarPort` 1.0.0 (`takeNotification` now takes `lookup`) | Architect; tech lead | This gate |
| 10 | Proposals confirmed by approving G3: ADR-F017-01 to 04, DEC-F017-01 to 10, 12, 14 to 18, 22 | Architect; tech lead; security lead | This gate |
| 11 | [Confirm] vendor facts (DEC-F017-11) | Architect (a person) | Before the first sandbox run |
| 12 | **Contract lint not run, and contracts not parsed** (P5 not passed). Parse: T-CTR-00, the first task. Lint: by G5 | Tech lead | Tasks stage (parse); G5 (lint) |
| 13 | Carried from G2: OI-08, OI-09, OI-04, OI-05, OI-07 | As spec | As spec |

Decided at plan feedback 2, so no longer open: OI-F017-01, OI-F017-02 (owner kept), DEC-F017-13, and the principles of DEC-F017-19 and DEC-F017-20 (`checklists/open-items.md`).

**Conditions, not passes**: P6, P7, P9 and P12. **Not run**: P5 (item 12).

## 6. Changes since the first G3 submission

- **Blocking 1, `takeNotification`**: the input is now `{notification, lookup}` and each entry is checked on its own (`unknown_subscription`, `client_state_mismatch`, `opted_out`). The output gains `refused`. Applied in the ports contract, data-model §3.4, ADR-F017-03, research R-04/R-05, CON-03 §2/§7/§11, architecture §10.3/§10.4 and the threat model (S-04, new S-08, D-04). T-SUB-02 has cases (a) to (f), including a two-subscription body, mixed opt-in, and a multi-entry body posted by the mock.
- **Blocking 2, deletions**: DEC-F017-21 is stated in data-model §3.2–3.3, CON-03 §3, the ports contract and plan "Access design". T-CHG-01 now includes a deleted event. The mock's in-process `removeEvent` is used, with no new HTTP control route. T-PRV-02 gains the `removed`-versus-unmarked-`updated` case.
- **Worth fixing**: T-CTR-00 is the first task (3). T-CHG-03 tests a stubbed 410, and T-CHG-04 tests `change_point_invalid` (4). The `readAttachment` sequence is in the ports contract and CON-02 §3, and T-ATT-02 now says "no `getAttachment` request" (5). DEC-F017-19 has a ceiling, the T-ATT-03 test and a Proposal value (6). The branch-tip text is corrected in plan and R-14 (7).
- **Spec**: FR-004 and Story 1 scenario 8 changed (ceiling), and one heading was added (OI-F017-01). G2 is stale by design.
- No human-owned file was edited.

## 7. Agent self-check

- I ran the "Plan and checklist" list of `prompts/author-self-check.md` again after these changes. The plan, data model, ports contract, CON-02, CON-03 and architecture use one spelling for `lookup`, `ExpectedSubscription`, `refused`, `refusedCount`, `unknown_subscription`, `client_state_mismatch`, `opted_out`, `attachment_too_large`, `delta_expired`, `change_point_invalid` and `CON02_ATTACHMENT_CEILING_BYTES`. A grep found no `expectedClientState` left except in ADR-F017-03's rejected option. Every new decision has an owner and a gate, and none undecided is marked satisfied. A spec change would otherwise have contradicted FR-004, so it is listed in `spec-changes.md`.
- **Checks run (Observed)**:
  - `check_graph_scopes.py`: PASSED.
  - `check_residency.py`: PASSED (12 unrecorded locations).
  - `check_gate.py --gate G2`: **FAILED, STALE** for `spec.md`. This is expected under decision 8, and approving G3 re-approves the spec.
- **Not run**:
  - YAML/JSON parse and compile of the four contract files. Running Node inline needed an approval that this non-interactive session cannot give. The parse is T-CTR-00, the first task.
  - Spectral lint.
  - Build, lint, type check and tests: no code changed.
- INJECTION-SUSPECT: none.

## 8. Recommendation (the agent's, not a decision)

Approve G3, re-approving the spec as listed in section 6. Items 2 to 4 of section 5 are due before G5 and do not block the tasks stage. Rules for the tasks stage: at most 40 tasks, T-CTR-00 first, one change request per task, and the most restrictive option for anything else, recorded as an assumption.

Waiting for human decision on G3.
