Blocked

# G3 pack — F-032 Notifications — prepared by agent for human review

Approver: architect (held by the product owner under WVR-001; for F-032 the coordinator decides the product owner's gate
decisions under DLG-001, except security, data handling, residency and cost, which stay open items for a person). The
security lead, the compliance owner and the catalogue owner decide the items marked for them.

**Why Blocked**: the G2 approval record says "OI-F032-SVC-TEAMS ... must be closed. The plan gate does not pass while it
is open." **Observed** 2026-12-18: SYS-003 `acts_as` is still `"signed-in user"` (`integration-catalogue.yaml` line 81).
The catalogue is human-owned. The wording to add is in `specs/032-notifications/checklists/open-items.md`. Everything
else in this pack is ready for review.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/032-notifications/spec.md` (unchanged since G2) | `38f05b030ac210d0319c340486f4e4061838419721ac9cbfea39ff800209a1ad` |
| `…/plan.md` | `e615cc2355e6a5cb692d87e5dd0834331951d8f3e3306dfc437bed4fe4a9592a` |
| `…/research.md` | `df8475d3d99ca6ce6aede1b95b74ad3ecf4f6f13c28d3e7e18db4b9bb777090d` |
| `…/data-model.md` | `127d6f3c4b4109f22bd3604d57fa8d0cbfcf0a36801ca81e694531e73bf13e7c` |
| `…/quickstart.md` | `e5f6c94e2f879eb3ddfbb6ecece4260792accbb9ce9673494a9835c84c97c284` |
| `…/contracts/teams-activity-graph.openapi.yaml` | `fb6ecc4b885cfc3c1a5871b475f5ac197a31d9a38c7396f3665e6c464d2fe294` |
| `…/contracts/notifications-bff.openapi.yaml` | `995cef744d263280b1cdacc78af0dc228f542e0f7ea929c61b1e2cea8fc042c5` |
| `…/contracts/teams-ports.md` | `014abde3d1b604df1c7d77f2ac7f9b10eccce431eb91b06cd49d1997a1fe8cd8` |
| `…/contracts/teams-seed.schema.json` | `7e86330c755999d195060f63ccaaab426e38891e76b53849b3fa10420badb6df` |
| `…/contracts/teams-answer-key.schema.json` | `1af0ff26d497e7c3a5955c94ac91869936302e3e812cc36c11a6aad01aa754b0` |
| `…/contracts/notification-settings.schema.json` | `96b99603c9114cf3a5e62d18ef78e060082f3eb727b6f45347f738134ecbd7f6` |
| `…/contracts/notification-screens-ui.md` | `f5aeaaaf5898a72637a82e490def1bea788b0be418ccf39d3d98faa05831d044` |
| `…/architecture/ADR-F032-01-notification-rows-in-the-record-store.md` | `88c52a2dd706190fd8a2f3e7e82f05e9916f79eba1aadcbd72181abc96f33f5e` |
| `…/architecture/ADR-F032-02-teams-activity-notification-through-graph.md` | `b2d9d4d13db25084a20657d96bafbaee627edc91699bde85decaba7108558459` |
| `…/architecture/ADR-F032-03-single-decision-point-for-teams-allowed.md` | `5cbb343ce27624108143c1523ff1671d937a30dc156b6b8ec7640644bd1ecbde` |
| `…/architecture/ADR-F032-04-raise-in-the-causing-request.md` | `ef5dacc3ded8f1f1f95c9a18e8d14e2654599eefe3d049ee04ccbfc9d7abb51a` |
| `…/architecture/ADR-F032-05-dedicated-teams-mock.md` | `1bdc19d50b7185b3c71430091df46a90958f910c9792a6655ebcf2a6bccaffa1` |
| `…/change-requests.md` (CR-F032-01 to CR-F032-09) | `4c2102697ab09bea3025f3d162ff00c0329a3b7f661b11b24883cb80058fda7d` |
| `…/connector-specifications/CON-04.md` (D11) | `4c3b541e817145168e37201c13ddc6cbb73e565d22fcb4a7a94d789458488181` |
| `…/mock-specifications/teams-mock.md` (D15) | `e65ef922b1e03bedaaa05cfbc23c1dcd70ab502d4611e0170a41e3859493e8ef` |
| `…/threat-model.md` (D04) | `e918783fe99765ca015b2099736f366b5354e051f1bcf9ea2ffe661c4945259f` |
| `…/privacy-assessment.md` (D12) | `207a201ff1408d619698861a66346a84325c20ff48f61681cf043d165037cdcd` |
| `…/ring-fencing-residency.md` (D14) | `16bcf4bdd3f4c7d28bddc8323904b055e863b264953f5d929eaa451f69e1011b` |
| `…/nfr-verification-plan.md` (D05) | `f5ea836666d7eee0ae522c8509cec9edf847ac0e747b1942a000a8dcd7588b59` |
| `…/test-strategy.md` (D07) | `7ed1d1df91c4b35a17efd0f6fbafe722389bba8f86adec930be4d10030dcffef` |
| `…/cost-model.md` (D13) | `52708d4fb6c090e1fa358f552ccbfbc11bfeb0841914819c460255da8dc3554c` |
| `…/checklists/requirements.md` | `3747aaa828e8f3aa7f3b268390cc33f7a1718bd2851820f01799c6eec3ceebad` |
| `…/checklists/spec-changes.md` | `783d6780dc6ebc4cd7241ce5360cb4d7543cf6cfb0c380fb033aac0a20643af2` |
| `…/checklists/open-items.md` | `2c750d27a06c7d1a2096357e14d730ef2b270739eee82c8fe60ef6ea67f47d2b` |
| `docs/architecture/architecture.md` (proposed change: new §32) | `89125c63330500feaf9d7445efcafdae9d761c05f19c775437a1b276ebfde9a2` |

Hashes from `python3 governance/scripts/check_gate.py --hash` on the files as they are now (**Observed**). The pack itself
is not hashed.

## 2. Summary

- **Rows, not copies.** One `srih_notification` row per event and recipient in SYS-006 is the in-hub entry and the Teams
  sent record; it holds references only. Choices in `srih_notificationchoice`. Store rules RS-45 to RS-49 (ADR-F032-01).
- **Raised where the event happens.** F-014's owner change, F-022's position action and F-023's escalation write the
  rows in the same all-or-nothing change, as the causing user (ADR-F032-04). Reminders come from F-021's listed read.
- **One decision point.** The scope-change store action sets "Teams allowed: no" in its own transaction; the job's
  conditional claim is the single decision point; the window after a claim is one content-free call ≤ 30,000 ms
  (ADR-F032-03, T-RACE-01). This answers G2 condition 3.
- **CON-04 and its mock.** One Graph operation, content-free (kind words and a fixed link), service identity, hub users
  only; the Teams mock on 3455 replaces the generic part (ADR-F032-02, ADR-F032-05). No email (Ruling 1).
- **Nine change requests** on merged features, no new package, service, cost or waiver.

## 3. Trace coverage

- 47 FRs, 5 NFRs and 12 SCs mapped in `plan.md` "Requirement-to-design map" and `test-strategy.md` (**Inferred**: by
  reading; the traceability script runs from the tasks stage, so it was not run).
- **Not satisfiable until a person acts**: Story 1 scenarios 9 and 10 (consulted users) need OI-F032-CONSULTED; the
  Teams send needs OI-F032-SVC-TEAMS and OI-F032-SVC-OUTBOX; sandbox needs OI-01 and OI-03. Each is named, owned and not
  marked satisfied.
- Out of scope as in the spec: FS-NOT-05 (F-031), email (OI-F032-EMAIL), tab and transcripts (F-018, Release 2).

## 4. Review results

- No independent E-review has run on this plan yet (E02, E03, E04, E07, E12, E14; E09 does not apply, the AI flag is No).
- Checks run in this session (**Observed**): `check_gate.py --gate G2 --feature 032` PASSED (before and after the
  edits); `check_residency.py` PASSED (0 region problems; 12 locations not recorded, SYS-003 among them, OI-03);
  `check_graph_scopes.py` PASSED (0 problems); the three JSON schemas parse (`jq empty`).
- **Not run**: contract lint (Spectral is not installed, P5); build, test, lint and type check (no code changed at this
  stage).

## 5. Assumptions and open questions

| ID | Item | Owner | By |
|---|---|---|---|
| OI-F032-SVC-TEAMS | List the Teams send as a no-user service use of SYS-003 (wording drafted) | Catalogue owner; security lead | **Before G3 passes** |
| OI-F032-SVC-OUTBOX | List the job's SYS-006 delivery use (wording drafted) | Catalogue owner; security lead | Before G4 |
| OI-F032-CONSULTED | Add the consulted relationship to SYS-006's reminder read | Catalogue owner | Before G4 |
| OI-F032-RACE | Accept the one-call window after a claim (RR-01) | Security lead | Before G5 |
| DEC-F032-09 | Ring-fenced scopes default `["retail-facing"]` (OI-F032-RESTRICTED) | Compliance owner | Before G5 |
| DEC-F032-11 | List retention 30 days (P-01) | Compliance owner | Before G5 |
| DEC-F032-15 | [Confirm] Graph facts | Architect (a person) | Before the first sandbox run |
| CR-F032-03 | Changes F-021's merged rule R-4 ("Consulted users never get it") to follow FS-COM-02 | Architect; product owner | G3 |
| CR-F032-05 | Replaces F-023's "What F-032 must do" (read event rows) with ADR-F032-04 | Architect | G3 |
| Spec open items | OI-01, OI-02, OI-03, OI-05, OI-F032-EMAIL, OI-F032-RESTRICTED, OI-F032-SVC-CAPTURE, OI-F032-SECALERT, OI-F032-R2CARRIERS | as spec | as spec |

## 6. Changes since last approval

- G2 approved `spec.md` at `38f05b030ac2` on 2026-12-18. The spec is unchanged (`checklists/spec-changes.md`).
- **Spec history for the approver (G2 condition 4)**: the spec went through spec feedback 1, 2 and 3 (coordinator rulings)
  and **spec feedback 4** (`specs/032-notifications/review/spec-feedback-4.md`, `e6a9634309cd`), a mechanical round that
  refreshed the G2 pack's hashes, counts, the A-03 row and the FS-COM-02 coverage row. Review pass 5 found 0 blocking.
  This plan stage did not edit the G2 pack.
- G2 conditions: see `plan.md` "G2 approval conditions" (one open: OI-F032-SVC-TEAMS).

## 7. Agent self-check

- Rules followed: A1, A4, A6; human-owned files not edited (the catalogue, register, standards and G2 pack are untouched;
  catalogue wording is drafted in `open-items.md` only); `AGENTS.md`, `CLAUDE.md` and `.github/` not touched; no agent
  context file update was asked or made.
- Delegations: two forks of this session wrote the D04, D05, D07, D12, D13, D14 documents and the D11, D15, ports,
  schemas, UI contract and quickstart. I read their reports, fixed the data-model names they flagged (F-003 seed field
  names, capture-waiting, port names, interrupted `sending`), fixed one threat-model reference, and checked the schemas
  parse. A code survey agent (read-only) supplied the **Observed** code facts; I checked the key ones myself
  (`job.ts:113`, RS-13, the scope-change path, the reminder rule R-4, the F-034 settings).
- Stop events: none. The plan gate's blocker is reported, not worked around.
- INJECTION-SUSPECT: none found.
- `prompts/author-self-check.md` plan list applied.

## 8. Recommendation (the agent's, not a decision)

**Do not approve yet.** Close OI-F032-SVC-TEAMS in the catalogue first (wording ready). Then run the independent plan
review (E02, E03, E04, E07, E12, E14) and `/speckit.checklist`. If the review finds no blocking issue, approve G3 with
these conditions: OI-F032-SVC-OUTBOX and OI-F032-CONSULTED before G4; OI-F032-RACE, DEC-F032-09 and DEC-F032-11 before
G5; the contract lint by G5.

Waiting for human decision on G3.
