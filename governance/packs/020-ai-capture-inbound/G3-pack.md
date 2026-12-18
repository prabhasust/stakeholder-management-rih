**Ready for review**

# G3 pack — F-020 AI capture (inbound) — prepared by agent for human review

For the approver of G3 (the coordinator under DLG-001 for the product owner; the security lead for DEC-F020-02; the owner of P6 for WVR-F020-01). Revised after plan feedback 1 (`review/plan-feedback-1.md`): DEC-F020-02 is decided; the product owner files WVR-F020-01 (§8).

## 1. What you are approving

Hashes from `check_gate.py --hash` / `sha256sum` (same values), taken after the last edit to each file.

| File | SHA-256 |
|---|---|
| `specs/020-ai-capture-inbound/spec.md` (changed after G2; `checklists/spec-changes.md`) | `2551466407ce60d0fcf10704f50310c283b4564a7417f76625df341a7e4ff2c9` |
| `specs/020-ai-capture-inbound/clarifications-pending.md` (Q2 sentence) | `4d6fd46c62660f3c62a60dbb6788787b398bf0307f7dcdd4c25c529c9fa88c93` |
| `specs/020-ai-capture-inbound/checklists/spec-changes.md` | `932933b79ebc6ce3c890808aebaeb2b2d39e773288c254c0f80e83e049fddbf1` |
| `specs/020-ai-capture-inbound/checklists/requirements.md` (unchanged since G2) | `2c8f69c3745dff004a183288d194130fb75511f78d9d6d91063849791510fd45` |
| `specs/020-ai-capture-inbound/plan.md` | `544ba5834ae7b4a3816feb2829f2ed1efa4c34a67c55a199277a8d09d566ef65` |
| `specs/020-ai-capture-inbound/research.md` | `c361dce3d91369a0aac5f9d65f68fafd5fa44954406de48d631f648e9e5ac9e0` |
| `specs/020-ai-capture-inbound/data-model.md` | `14a5b46b9b1313098368c16b599ad6a4fc8053d8b993ff67a3cda1614801be82` |
| `specs/020-ai-capture-inbound/quickstart.md` | `4fe8d2101664b3223de8344295e7255f0d4f53b76178e9ef1d5388a4580c1a94` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-bff.openapi.yaml` (1.0.0) | `357cc180f9a650c4c6aa86fbdc8fa215ccffa6cac2bad4a824804b57b7c99be2` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` (port 1.3.0 delta) | `baa78f025564a8a5729f7037d400326a784d1c0554f042e66c28ef5f81d0b196` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal.schema.json` | `ac245e2cf3276f9b344a3121eb16ed6c70839cfb09d75d8fcf7db23041bb766f` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-seed.schema.json` | `eb3b766b1707a29bbb3b3c16ba90995ed7fea18e00fdbeca67708a5da8f9383b` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-answer-key.schema.json` | `bca7171977f0eab46ba7fc70a4e36f6a30b2c41152ee522486ab5937db287a7d` |
| `specs/020-ai-capture-inbound/contracts/ai-capture-screens-ui.md` | `637fc191dcd1f5f321d012c1fced1203e621a22539433a5d625f4744d2da9a82` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-01-proposal-held-in-the-ai-suggestion-log.md` | `cae728b1e327127d09ed16ff2bf02e1f7e8e20a4621cea137e4625f6a7470f65` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-02-proposal-door-asked-once-review-never-waits.md` | `e996bc4b14e1e107cbcd4c810bed3cf875dcb34e9e33b0a98f873c04427756ab` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-03-capture-proposal-operation-on-con-11.md` | `78d8ae3d55714b9e3b5bc5df39f7650fac5a9650f7880e7f0e1ff50d420f48bf` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-04-two-phase-confirm-for-commitments-and-log-outcomes.md` | `9b946b5e6db772a07e9d12d2be2d567d0eec395a5bfaf150865b50fb5092bd1e` |
| `specs/020-ai-capture-inbound/architecture/ADR-F020-05-ai-suggestion-log-writer.md` | `f8f5f4cb8c63a132a074904971e41915de1a573f8f0d32906e0b6dfa1f36c5ef` |
| `specs/020-ai-capture-inbound/architecture/WVR-F020-01-draft.md` (F13 draft) | `4bdd737f9371ce8673afcf5dddeb371087a3ab9af30d7cb1df991aa2d4575daf` |
| `specs/020-ai-capture-inbound/architecture/change-requests.md` (CR-F020-01 to 08) | `a00a7493429724c232d57d069fd966cd0d7328719bd5787f9c218de4e64f539d` |
| `specs/020-ai-capture-inbound/connector-specification-update.md` (D11 delta) | `166d370766fefed5298115a382da94ae022f310bb35070def3da84d9ac71d560` |
| `specs/020-ai-capture-inbound/mock-specification-update.md` (D15 delta) | `f1f6918662e3d359c656ea897162f20705cc92048d71e70e56fed8ed5682b5db` |
| `specs/020-ai-capture-inbound/threat-model.md` (D04) | `de2e62d3bcf1e8e96dc58e970648ebab4b7c26dff123b88ef1e511ae6c12dfb3` |
| `specs/020-ai-capture-inbound/privacy-assessment.md` (D12) | `7f8d1cf7d5f028df82b8322451d77bc73a421b5f700e5c9b94664c24a2661fe2` |
| `specs/020-ai-capture-inbound/ring-fencing-residency.md` (D14) | `82e7cc567eff89f4c5acd6eb2347a451e957749858f9ebbbe86780af2b916f23` |
| `specs/020-ai-capture-inbound/nfr-verification-plan.md` (D05) | `bfb0e5a0d4befb54b985005b437fbe69b3c010fd85816e5f770ba89c2453b48d` |
| `specs/020-ai-capture-inbound/test-strategy.md` (D07) | `89885e0acc255e9ecb91ba070ffe8176f30718d7b12a9061bfca6fd4d40b39b9` |
| `specs/020-ai-capture-inbound/cost-model.md` (D13) | `c10872c01523b52fef44e51a412a39d193d3370acd7f7af57bd037ca502c409b` |
| `docs/architecture/architecture.md` (§20 added; before: `20a67d51a043…`) | `470f7716410e9070657947b8bedf1d17e071d0d9f7387260b8dd6086fa344109` |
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

- **Run by the coordinator, 10 Dec 2026** (not by this author): the independent plan review (0 blocking), E09 and E12, both passed with conditions. The conditions are items 1 to 10 of `plan-feedback-1.md`; each is applied (`review/impact.md`). **E09 runs again at G5** on the instruction file content.
- **Contract lint and parse: not run.** Spectral is not installed, and the parse command needed a permission that was not granted in this session. P5 is **not** marked passed. Under DEC-F020-17 the first implement task parses the five machine-readable contracts, and a person runs the lint by G5.
- **Observed** (2026-12-10, this session):
  - `check_gate.py --baseline` passed.
  - `check_gate.py --gate G2` passed at the start of the session.
  - After the plan-stage spec edits, `check_gate.py --gate G2` reports **STALE**, because `spec.md` changed after approval. The edits are the two the G2 approval note carried to the plan, plus one edge case (`checklists/spec-changes.md` rows 1 to 4). They are for re-approval with this gate, as F-019 did.
- Critical or High findings open: none known. WVR-F020-01 is decided but still to be filed by the product owner (§8).

## 5. Assumptions and open questions, with owners

| Item | Owner | Gate | Status |
|---|---|---|---|
| **DEC-F020-02** Log writer: listed service identity with create and one outcome update (ADR-F020-05 option 1), or the fallback (create-only, with a spec change to FR-016 and Q5) | Security lead (product owner, 10 Dec 2026, about 11:50) | G3 | **Decided: option 1**, with four compensating controls; T-SBX-03 before the first sandbox use |
| **WVR-F020-01** Waiver of P6's "create-only" for `srih_aisuggestion` only (`architecture/WVR-F020-01-draft.md`) | Owner of P6 (product owner under WVR-001) | Before sandbox | **Decided; the product owner files it** under `governance/decisions/` |
| OI-08 (plan) A log row cannot be corrected and no delete exists for anyone; reconcile with PA-02 | Product owner; compliance owner | Before sandbox | **Open** |
| PA-01 to PA-03 (original AI value on edited rows; log retention; REG-003 and REG-004) | Compliance owner | PA-01 before G5; PA-02 before sandbox; PA-03 before G7 | **Open** |
| NFR-AI-12 approval | Product owner; compliance owner | Before sandbox (enforced in code) | **Open** |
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

Ready for the G3 decision. Before or with it:
1. the product owner files **WVR-F020-01** under `governance/decisions/` (DEC-F020-02 is decided);
2. re-approve `spec.md` (spec-changes rows 1 to 4) with the plan;
3. run `/speckit.checklist`.

Before sandbox: T-SBX-03, the NFR-AI-12 approval, OI-08 and the PA-02 answer. E09 runs again at G5.

Particular attention:
- CR-F020-02 (b), which changes F-019's sentiment default;
- the two-phase confirm (ADR-F020-04);
- DEC-F020-16 (inbound sentiment and SYS-009's classes).

Waiting for human decision on G3.
