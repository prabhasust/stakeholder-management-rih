**Ready for review**

# G3 pack — F-020 AI capture (inbound) — prepared by agent for human review

For the approver of G3 (the coordinator under DLG-001 for the product owner; the security lead for DEC-F020-02; the owner of P6 for WVR-F020-01). Two items must be decided **before** G3 can be approved (§8).

## 1. What you are approving

Hashes from `check_gate.py --hash` / `sha256sum` (same values), taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/020-ai-capture-inbound/spec.md` (changed after G2; `checklists/spec-changes.md`) | `2551466407ce60d0fcf10704f50310c283b4564a7417f76625df341a7e4ff2c9` |
| `specs/020-ai-capture-inbound/clarifications-pending.md` (Q2 sentence) | `f64af6a4cb73db9ccfd66dbd93538e3abc391f38006bf18eb2ceaa85c5745477` |
| `specs/020-ai-capture-inbound/checklists/spec-changes.md` | `932933b79ebc6ce3c890808aebaeb2b2d39e773288c254c0f80e83e049fddbf1` |
| `specs/020-ai-capture-inbound/checklists/requirements.md` (unchanged since G2) | `2c8f69c3745dff004a183288d194130fb75511f78d9d6d91063849791510fd45` |
| `specs/020-ai-capture-inbound/plan.md` | `4fe69e1a9188873ab019a038aa31e622ac7238cc0f558a26d1de9dcde7e50c9d` |
| `specs/020-ai-capture-inbound/research.md` | `ba469cc5f0bf339b993465b05c0ad1edaa8250cfaa1abe9dc5e38adecf5fff67` |
| `specs/020-ai-capture-inbound/data-model.md` | `60691f9fe46f62c0772dd1c7c85313b7a786cf5d03ad763af066b1311702b7d5` |
| `specs/020-ai-capture-inbound/quickstart.md` | `443ca9f57c0f9cf34b2712906f32f7af381d355954b03e06eb24da4e4333428f` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml` (1.0.0) | `f7332062039c7b150321609c569b5f1dd489c46388d721f6c20f700beb404ad2` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` (port 1.3.0 delta) | `baa78f025564a8a5729f7037d400326a784d1c0554f042e66c28ef5f81d0b196` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal.schema.json` | `ac245e2cf3276f9b344a3121eb16ed6c70839cfb09d75d8fcf7db23041bb766f` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-seed.schema.json` | `eb3b766b1707a29bbb3b3c16ba90995ed7fea18e00fdbeca67708a5da8f9383b` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-answer-key.schema.json` | `bca7171977f0eab46ba7fc70a4e36f6a30b2c41152ee522486ab5937db287a7d` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-screens-ui.md` | `637fc191dcd1f5f321d012c1fced1203e621a22539433a5d625f4744d2da9a82` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-01-proposal-held-in-the-ai-suggestion-log.md` | `cae728b1e327127d09ed16ff2bf02e1f7e8e20a4621cea137e4625f6a7470f65` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-02-proposal-door-asked-once-review-never-waits.md` | `e996bc4b14e1e107cbcd4c810bed3cf875dcb34e9e33b0a98f873c04427756ab` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-03-capture-proposal-operation-on-con-11.md` | `cb12cc38abb4a7eaeb56b136fd86def9298404f9785dc61f4f37cf2e06b2d866` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-04-two-phase-confirm-for-commitments-and-log-outcomes.md` | `9b946b5e6db772a07e9d12d2be2d567d0eec395a5bfaf150865b50fb5092bd1e` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-05-ai-suggestion-log-writer.md` | `6f64c06399ceacf5f30aecbe993d3586b543059054381f4bb9482595574b71c7` |
| `specs/020-ai-capture-inbound/architecture/WVR-F020-01-draft.md` (F13 draft) | `ea56322b4cd33fecb9462024a158cdbc20c8dc567687bb6aeb430adb579b6151` |
| `specs/020-ai-capture-inbound/architecture/change-requests.md` (CR-F020-01 to 08) | `90bd35769eabd0b5a9013384fcaf1c38575525f3d51f58f3886227b46612d16a` |
| `specs/020-ai-capture-inbound/connector-specification-update.md` (D11 delta) | `8991791a171c364011ee04421e9e3039e593b539228231cbd7a56df3d58f58e4` |
| `specs/020-ai-capture-inbound/mock-specification-update.md` (D15 delta) | `f1f6918662e3d359c656ea897162f20705cc92048d71e70e56fed8ed5682b5db` |
| `specs/020-ai-capture-inbound/threat-model.md` (D04) | `1566a38bf62704acf8441c2253f7c2c9bdb4d82b5df275aea9cd34b89cab29d9` |
| `specs/020-ai-capture-inbound/privacy-assessment.md` (D12) | `19f3785edc06cc3c74fd361fe3dbfbb8594fd15bf016cd9db850eda57daa4ab3` |
| `specs/020-ai-capture-inbound/ring-fencing-residency.md` (D14) | `ed26b247dd53ee430f536c9f342bf423fb2a592bd8a25bfb4a1e175d8988e499` |
| `specs/020-ai-capture-inbound/nfr-verification-plan.md` (D05) | `bfb0e5a0d4befb54b985005b437fbe69b3c010fd85816e5f770ba89c2453b48d` |
| `specs/020-ai-capture-inbound/test-strategy.md` (D07) | `35f449839508744d7b597202e5488291c2cfba21a4070d41c12b15a3874830b8` |
| `specs/020-ai-capture-inbound/cost-model.md` (D13) | `c10872c01523b52fef44e51a412a39d193d3370acd7f7af57bd037ca502c409b` |
| `docs/architecture/architecture.md` (§20 added; before: `20a67d51a043…`) | `a8a76b9c250cac90d528bcbd9ee37db3931ad5f5a6ca0ed47d7c6d8c6cd9064c` |
| `governance/approvals/020-ai-capture-inbound/G2.yaml` (input) | `29148bd193c01db764c39ab0cd3afaa9e5c7a127fca258465e2b259abc14c6c3` |
| `specs/020-ai-capture-inbound/review/spec-feedback-1.md`, `review/impact.md`, `reviews/spec-review.md` (inputs) | `1aa3fc8212bd…`, `626f7afc0dda…`, `ab599b6409dd…` |

## 2. Summary in five lines

- For each email or meeting capture item the user first opens, a new door `requestCaptureProposal` asks the assistant once, as the user, through a new CON-11 operation `proposeCaptureFields` (change request CR-F020-02 on F-019). The review never waits for it (ADR-F020-02, ADR-F020-03). No note text, attachment or hub record is sent.
- Every proposed value is checked as the user (PC-01 to PC-09) before it is stored and before every view. It is kept as one AI Suggestion log row with no outcome, and the capture item gets one small new column for the request's state (ADR-F020-01). A value that fails a check leaves no row.
- Confirm takes an `ai` part. The server decides each outcome and each role source (AC-01 to AC-07). Accepted draft commitments are created through F-021's rules, and outcomes are recorded, in an idempotent second phase finished by `finishCaptureFollowUps` (ADR-F020-04). Dismissal records every row `rejected` and empties it (Q5).
- Sentiment starts Off. It can be set to Suggest only in a simulation environment, or with a recorded privacy sign-off (SM-01 to SM-05). It is never requested for, or shown to, a user without the column profile.
- Pack 2.16.0 → 2.17.0, built by script:
  - the 80 hard cases and 15 traps made reachable as capture items;
  - the showcase email and new access, canary and out-of-rule cases;
  - an AI answer key, scripted mock proposals, a sandbox prompt file and a scoring run.

  There are 13 screen states to picture. Eight additive change requests on merged features. Run cost in this build is zero.

## 3. Trace coverage

**Inferred** (read while writing; the traceability script is a later stage's): every FR (FR-001 to FR-039), NFR-001 to NFR-004 and SC-001 to SC-009 maps to a plan component and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests"). Partial and out-of-scope IDs are as the spec's coverage table (FS-AIC-01 and FS-CAP-07 Partial for pasted notes, Q2). **Missing**: none known.

## 4. Review results

- **Not run** (a builder does not arrange its own review):
  - the independent plan review (E02, E03);
  - E09, the AI feature safety review. The G2 note says E09 is due at this gate under WVR-002;
  - E12, the connector review of the CON-11 change;
  - E06.

  The coordinator runs them, as for F-019.
- **Contract lint and parse: not run.** Spectral is not installed, and the parse command needed a permission that was not granted in this session. P5 is **not** marked passed. Under DEC-F020-17 the first implement task parses the five machine-readable contracts, and a person runs the lint by G5.
- **Observed** (2026-12-10, this session):
  - `check_gate.py --baseline` passed.
  - `check_gate.py --gate G2` passed at the start of the session.
  - After the plan-stage spec edits, `check_gate.py --gate G2` reports **STALE**, because `spec.md` changed after approval. The edits are the two the G2 approval note carried to the plan, plus one edge case (`checklists/spec-changes.md` rows 1 to 4). They are for re-approval with this gate, as F-019 did.
- Critical or High findings open: **DEC-F020-02 and WVR-F020-01** (§8). No other.

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| **DEC-F020-02** Log writer: listed service identity with create and one outcome update (ADR-F020-05 option 1), or the fallback (create-only, with a spec change to FR-016 and Q5) | Security lead | **Before G3 approval** | **Open** |
| **WVR-F020-01** Waiver of P6's "create-only" for `srih_aisuggestion` only (`architecture/WVR-F020-01-draft.md`) | Owner of P6 (tech lead and architect; product owner under WVR-001) | **Before G3 approval** (only if option 1) | **Requested** |
| ADR-F020-01 to 05; CR-F020-01 to 08 (CR-F020-02 (b) changes F-019's sentiment default, Q4) | Architect; each owner | G3 | Proposed |
| IA-07 deviation (ADR-F020-02) | Architect | G3 | Proposed |
| DEC-F020-03 to 15 (screen retry; event names [Confirm]; caps; phase-2 refusal; server-decided outcomes; not-known names; no row for dropped values; organisations; simulation environment; pack 2.17.0; test users; summary over 4,000 dropped; AI query entry scope) | As `plan.md` | G3 (DEC-F020-12 before implement) | Proposed |
| DEC-F020-16 SYS-009 `data_classes` list no `opinion`; does the list govern the inbound sentiment value? | Catalogue owner; compliance owner | Before sentiment Suggest outside simulation | **Open** |
| DEC-F020-17 Contract parse (first implement task) and lint (G5) | Tech lead | Implement; G5 | **Open** |
| DEC-F020-18 Notice mentions AI capture (joins DEC-F018-26) | Compliance owner | Before G7 | **Open** |
| Privacy items in `privacy-assessment.md` (REG-003, REG-004 candidates; log retention; the AI's original value on edited rows readable after confirm) | Compliance owner | G3 | For decision |
| Catalogue entries (human-owned): SYS-006 service use `ai-suggestion-log-writer`; SYS-009 inbound classes; SYS-009 residency (spec OI-04) | Catalogue owner | Before G4; before sandbox | **Open** |
| [Confirm] Copilot Studio event-activity trigger and reply (ADR-F020-03); real RS-24 control (T-SBX-03) | Architect; security lead (a person) | Before the first sandbox run | **Open** |
| Spec P-01 to P-12 and A-01 to A-05 (due at G3) | As spec | G3 | Proposed; confirmed by approving G3 |
| Spec OI-02 to OI-07 | As spec | As spec | **Open** |

## 6. Changes since last approval

`spec.md` and `clarifications-pending.md` (`checklists/spec-changes.md`):
- **Row 1**: Story 7 sc. 4 stale words (G2 note).
- **Row 2**: Q2's "a baseline change request is raised" now says none is raised by F-020; raising one is the product owner's choice (G2 note).
- **Row 3**: the edge case for a summary over 4,000 characters. It is now dropped like a failed value, not shown for editing (DEC-F020-14).
- **Row 4**: the Status line.

No requirement, scenario or success criterion changes. Row 3 narrows a **Proposal**-labelled edge case.

## 7. Agent self-check

- The author self-check plan list was run and its findings fixed:
  - **Constitution Check:** all 21 principles, each mapped to its control and evidence. Conditions are not passed: P6, P7, P9, P12 and P14 are conditions, and P5 is not run.
  - **Architecture §20:** seven sequences, each with failure paths.
  - **One identifier list:** data-model §1. Spellings were checked across plan, contracts, D-documents and §20 by search.
  - **Doors:** each has input limits, 401, 403, 404, 429 and 503, Problem bodies, `additionalProperties: false`, and `x-data-class` on every scalar.
  - **Threat model:** a control and a test per threat, plus a privacy table. The T-SBX meanings were aligned with the test strategy.
  - **Cost and rollback:** stated, with zeros explained.
  - **Decisions:** everything undecided is named, with an owner and a gate. Sources cite path, version and hash.
- **Not run:** build, lint, type check, tests and security scan. The plan stage changes no code.
- **Agent context update skipped.** `CLAUDE.md` and `AGENTS.md` are human-owned.
- **No human-owned file edited.** The waiver and catalogue entries are drafted for a person.
- **Delegations:** three forks of this agent wrote the threat model, privacy and ring-fencing documents, the test strategy, NFR plan and cost model, and architecture §20 and the D11/D15 deltas. The author read their reports, aligned the T-SBX test meanings, and searched for drift in door names and states.
- **Stop events:** none. The G2 STALE is explained in §4. **INJECTION-SUSPECT:** none. Injection-trap text in the pack is test data.

## 8. Recommendation (the agent's, not a decision)

Do not approve G3 until:
1. the security lead decides **DEC-F020-02**;
2. if option 1, the owner of P6 decides **WVR-F020-01**.

Then:

3. Run `/speckit.checklist`.
4. Have the coordinator run the independent plan review, E09 and E12.
5. Re-approve `spec.md` (spec-changes rows 1 to 4) with the plan.

Particular attention:
- CR-F020-02 (b), which changes F-019's sentiment default;
- the two-phase confirm (ADR-F020-04);
- DEC-F020-16 (inbound sentiment and SYS-009's classes).

Waiting for human decision on G3.
