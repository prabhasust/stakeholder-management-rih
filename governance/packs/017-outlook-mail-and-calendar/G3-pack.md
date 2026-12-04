# G3 pack — 017-outlook-mail-and-calendar — prepared by agent for human review

**Ready for review.** First G3 submission. The plan follows the G2 approval note. **The spec is unchanged since G2** (section 6). Item 1 of that note (a heading in the spec) was **not** applied: adding it would make G2 stale and stop the plan stage. It is open item 1 below. People's decisions are in section 5, and none is marked satisfied. **Contract lint (Spectral) was not run, and the contract files were not parsed this session, so P5 is not marked passed** (section 7).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` (unchanged; G2-approved) | `fe2a8e593cfb62346d099d96df60188e5800cd39213f51f880acb781510d1274` |
| `specs/017-outlook-mail-and-calendar/plan.md` | `93c44dc5357484bcd3554df15ee31d5f1393e5f8a6ed15fc271fe66ce3ec8154` |
| `specs/017-outlook-mail-and-calendar/research.md` | `c0d9d384dfa1dbac67a7cfe8b7187d5f1f8ef5353fb42bf22b82049898a9d704` |
| `specs/017-outlook-mail-and-calendar/data-model.md` | `21cab5559a865c0e512b19e554f481a916b331c9797b7df050513c3b9a3c156d` |
| `specs/017-outlook-mail-and-calendar/quickstart.md` | `5a5343524c2d045c9f0ca59ca200bcef7ab59d96683634479c34fad978a7344f` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-mail-graph.openapi.yaml` | `d044a18a9da5856cedb564ef2174599f926bdadbbb549b8ca1a6147002cfef64` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-calendar-graph.openapi.yaml` | `3bd40b4ea40c14a5ee8137dacf9906ed36c6b275f2178141b4354e85ae66c784` |
| `specs/017-outlook-mail-and-calendar/contracts/outlook-ports.md` | `5c96df2c303d85b28f6611fa3014e96724a95967ed90875df9d95f41b984baf2` |
| `specs/017-outlook-mail-and-calendar/contracts/mail-seed.schema.json` | `52cbcd2014c254e2704238defb75f98bc170b7177603fe673ec73c22beac4167` |
| `specs/017-outlook-mail-and-calendar/contracts/calendar-seed.schema.json` | `9266205d3816e2a29883efe44091c80b8bcdec48ddf2c70bc9be5a31de129d93` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-01-outlook-mocks-copy-graph-mail-and-calendar.md` | `1c2c26e2e05fe475dddbb07b166d6d7c11ef481ef2b91f834fc07b6f58bc52c3` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-02-dedicated-outlook-mocks-replace-generic-seeded-mocks.md` | `56bc65049139973f335a5153228262eb991e8961bdccfc05adeda10e1e597c15` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-03-stateless-calendar-connector-with-caller-held-state.md` | `f5a82f291e3a1dc9cdbee261ca0cf786758c1e25addac82ffbd078c7ed08dfa2` |
| `specs/017-outlook-mail-and-calendar/architecture/ADR-F017-04-mail-and-calendar-owners-from-seeded-hub-users.md` | `4919885bf585d9e1839bb05355fdedb521e7365a3877ca284dbf52b91360380c` |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-02.md` (D11) | `7689d3b64e2aac91a1e7bd7b734885883817052799079019020c811af6927c9b` |
| `specs/017-outlook-mail-and-calendar/connector-specifications/CON-03.md` (D11) | `7e23af6e5dabe7112b82acc9fa50445461ef3564037de54e0f34001d4ed0616d` |
| `specs/017-outlook-mail-and-calendar/mock-specifications/mail-mock.md` (D15) | `2ecc168b9d3ce61e4015db06caf27db460a150dd3bda9c481af5f95918eac05f` |
| `specs/017-outlook-mail-and-calendar/mock-specifications/calendar-mock.md` (D15) | `9cd064f44c7db480c3f80653cbca3332cf222175cfb690253dfc5fed89853d0e` |
| `specs/017-outlook-mail-and-calendar/threat-model.md` (D04) | `2dc57309082ec794408055bc5f55c609969b3a6518c72df1e2e8ba2a1f68e52a` |
| `specs/017-outlook-mail-and-calendar/privacy-assessment.md` (D12) | `5ce8760a2f304728bd13612af9ae2ab9c9519cae715cbe78906bbf350820bb05` |
| `specs/017-outlook-mail-and-calendar/ring-fencing-residency.md` (D14) | `209300b9bdc84a06e876ba587d2636d08bab7edb9f647c52f6cdd6080e63fa32` |
| `specs/017-outlook-mail-and-calendar/nfr-verification-plan.md` (D05) | `19fd41eb85fc7809f6c42dfd704bf5bed2ae62d2cf9ed16f1c8941eb1b2aaa92` |
| `specs/017-outlook-mail-and-calendar/test-strategy.md` (D07) | `07406953cce55def46643e4ea7915d0a75260ae83928c3b0777d63857c45fa36` |
| `specs/017-outlook-mail-and-calendar/cost-model.md` (D13) | `130a5f19493e755854eaaf852f8275477b08846ebd58a1a341b1dab2f92b0dc0` |
| `specs/017-outlook-mail-and-calendar/checklists/spec-changes.md` | `2538d375945a973b9bf2d0ed6b477b706a79785678fb19fc958f7586fa0eabf4` |
| `specs/017-outlook-mail-and-calendar/checklists/open-items.md` | `8e7f510abacd3c175d6b4466ddbc1053994ebf7a750630b9ee05eb39982b8f66` |
| `specs/017-outlook-mail-and-calendar/checklists/requirements.md` (unchanged; 16 of 16 ticked) | `c5c8cc7d128ae3983d7209612484ed6e69442839074f8b71fbff0be120ace2ec` |
| `specs/017-outlook-mail-and-calendar/clarifications-pending.md` (unchanged) | `41d41c11f6a373a037e571bc9adedc92be3ebd914bbfc7ba37bdd7c717167bd9` |
| `specs/017-outlook-mail-and-calendar/review/replanning-items.md` | `c050cc5168fa315521eaee7d59d21d6ff6d039619eea63ec76fcfe1e7f9052dc` |
| `docs/architecture/architecture.md` (§1 note, §3 rows, new §10 with seven sequences) | `17e19e5aebf46a73d6c5664222cc81966f63d34011fad6a31c2cb3c2f4d2d851` |

Hashes from `check_gate.py --hash` (**Observed**).

## 2. Summary in five lines

1. CON-02 reads only the one message a user chose to save, and its file attachments, as that user on Graph `/me` paths. It has no list, search or send (Q1, Q4).
2. CON-03 reads only the user's own events, and only with their token in their session (Q2). It skips private, confidential and personal events on every route, and keeps no state: the caller passes in the opt-in state, the change point and the expected client state each time (feedback decision 2, ADR-F017-03).
3. Two Graph-copying mocks run on loopback ports 3445 and 3446 and replace the generic `mock-SYS-002`/`mock-SYS-021` parts in `npm run start:local`. They apply rules OM-01 to OM-08, throttle with a retry time, copy the subscription address check and expiry, and take in the scenario engine's mail and meeting events (ADR-F017-01, ADR-F017-02).
4. The pack goes from 2.5.0 to 2.6.0, and all 25 seed files are re-derived. Mail and calendar items gain owners through a fixed cast-to-hub-user mapping (ADR-F017-04), plus attachments, privacy markings, Graph-shaped real forms and class caps (Q3). 10 of the 20 engagers are opted in, and the answer key gets per-test entries.
5. No new package, service identity, store, route, region or charge. The notification receiving route belongs to F-018.

## 3. Trace coverage

- FR-001 to FR-039, NFR-001 to NFR-004 and SC-001 to SC-013 each map to a design element and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests"). **Inferred** from reading the files.
- `check_traceability.py --feature 017-outlook-mail-and-calendar`: **Observed** TRACEABILITY FAILED, only because `tasks.md` does not exist yet ("tasks.md missing"). GTE-SPEC-02 is checked at G4.
- Partial by design, as the spec's coverage table says: access evidence is simulated early warning only (NFR-INT-11), headroom is F-036's, and capture end to end is F-018's.

## 4. Review results

- No E-review of this plan has been run. A builder does not arrange its own review. **Worth running**: E12 (connectors: the stateless calendar design and the change-point rule), E13 (access and ring-fencing: privacy skip, one `not_found`) and E02 (architecture: replacing the generic mock parts).
- Ring-fencing findings (`ring-fencing-residency.md` §4): RF-01 (residency not recorded), RF-02 (real evidence is sandbox only) and RF-03 (IT-06 under Q3) are open.

## 5. Decisions and open questions, with owners

| # | Item | Owner | By |
|---|---|---|---|
| 1 | **OI-F017-01**: the G2 note asks for a spec heading. It was not applied, because adding it makes G2 stale. Either add it and re-approve the spec with this gate, or drop the request | Product owner | This gate |
| 2 | **OI-F017-02**: F-043's spec says item S1 "must be settled before F-017 reaches G3". Q3 settles F-017's targets. F-043 Story 3 scenario 3 loses its input, and the catalogue owner must accept that as part of OI-09 | Catalogue owner | This gate |
| 3 | **OI-01**: `Mail.Read` and `Calendars.Read` (delegated) are `proposed` in the register. They are not named in code meanwhile (DEC-F017-17) | Security lead | Before any use outside simulated mode |
| 4 | **OI-03**: SYS-002 and SYS-021 residency is not recorded. Both connectors refuse to be enabled until it is `Australia` | Architect (catalogue owner) | Before sandbox use |
| 5 | **OI-F017-03**: no on-behalf-of exchange exists (F-004), so no sandbox run is possible yet | F-004 owner; security lead | Before the first sandbox run |
| 6 | **DEC-F017-13**: opt-in half counted over the 20 seeded users with `personaKey` `engager` | Product owner | This gate |
| 7 | **DEC-F017-19**: no attachment size ceiling in F-017 (residual D-03) | Architect | This gate |
| 8 | **DEC-F017-20**: delta token unknown at Outlook. The caller re-reads the window (residual C-03) | Security lead | This gate |
| 9 | **CR-F017-01** (seed and pack shape) and **CR-F017-02** (started-system parts, probe sub-doors, served-contracts list); new ports `MailPort` and `CalendarPort` 1.0.0 | Architect; tech lead | This gate |
| 10 | Proposals confirmed by approving G3: ADR-F017-01 to 04, DEC-F017-01 to 10, 12, 14 to 18 (including P-05's self-throttle value: 30 requests per user per 1,000 ms) | Architect; tech lead; security lead | This gate |
| 11 | [Confirm] vendor facts (DEC-F017-11) | Architect (a person) | Before the first sandbox run |
| 12 | **Contract lint not run, and contracts not parsed** this session (P5 not passed) | Tech lead | Before approval (parse); by G5 (lint) |
| 13 | Carried from G2: OI-08 (D19 vs NFR-SEC-A07, security lead) and OI-09 (IT-06 / Correspondence, catalogue owner and product owner, before F-018's spec gate); OI-04, OI-05, OI-07 | As spec | As spec |
| 14 | Replanning asks (`review/replanning-items.md`): F-018 receiving route and caller-held records; on-behalf-of exchange | Product owner | Next replanning |

**Conditions, not passes** (plan Constitution Check): P6 (items 3 and 5), P7 (simulated early warning), P9 (item 4), P12 (headroom at F-036). **Not run**: P5 (item 12).

## 6. Changes since last approval

- `spec.md` is unchanged since G2: **Observed** hash `fe2a8e593cfb…`, equal to `G2.yaml`; `check_gate.py --gate G2` PASSED.
- G2 note item 2 (G2-pack line 71 correction) was already in place (**Observed**).
- `docs/architecture/architecture.md` gains a §1 note, four §3 rows and §10.
- No human-owned file was edited. `features.yml`, the permission register, the catalogue, and the files of F-003, F-013 and F-043 are listed as asks or as change requests for implement. They were not changed.

## 7. Agent self-check

- I followed `prompts/plan-context.md`: the plan has a cross-feature section, names the new shared modules, and updates the system view with a sequence and failure path per flow. I also ran the plan list of `prompts/author-self-check.md`:
  - Constitution Check P1 to P20 with controls, including P3's reused and first-defined items.
  - One spelling across the plan, data model, contracts and architecture for: part names `outlook-mail` and `outlook-calendar`; rule ids `not_read`, `opted_out`, `client_state_mismatch`, `address_check_failed`, `change_point_invalid` and `delta_expired`; and the five sub-door names.
  - Every contract operation has input limits, 401 and 403, 429 with `Retry-After`, Graph error bodies, and refuses undeclared properties. The two receiving-address webhooks carry no token by design, and their descriptions say why.
  - The threat model has a LINDDUN table, and every threat has a test or a named residual.
  - The plan has cost classes, the cost owner and rollback; exact versions and commands; every open item named with an owner and a gate; and Sources tables with hashes.
- **Checks run (Observed)**:
  - `check_gate.py --gate G2`: PASSED, before and after the plan.
  - `check_graph_scopes.py`: PASSED.
  - `check_residency.py`: PASSED (12 unrecorded locations, including SYS-002 and SYS-021).
  - `check_traceability.py`: failed only because `tasks.md` is missing.
- **Not run**:
  - A YAML parse of the two OpenAPI files and a JSON parse of the two schemas. Both inline Python and Node needed an approval this non-interactive session cannot give. **Parse all four before approving.**
  - Spectral lint: not installed, not run.
  - Build, lint, type-check and tests: no code changed.
- `.specify/scripts/bash/setup-plan.sh` could not be run (permission). The plan was written by hand from the template's structure. No agent context file was updated (AGENTS.md rule).
- Stop events: none in this run. The earlier stop note (`governance/stops/2026-12-05-017-plan-g2-stale.md`) no longer applies, because G2 passes.
- INJECTION-SUSPECT: none. The pack's trap text in `sys-002` seeds was not read into this work.

## 8. Recommendation (the agent's, not a decision)

Approve G3 once you have:
- parsed the four contract files;
- decided items 1, 2 and 6 to 9 of section 5;
- accepted or rejected residuals D-03 and C-03.

Implement in simulated mode needs none of items 3 to 5. T001 must re-read the base pack version (DEC-F017-14).

Waiting for human decision on G3.
