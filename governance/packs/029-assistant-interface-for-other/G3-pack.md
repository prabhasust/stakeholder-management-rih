Ready for review

# G3 pack — F-029 Assistant interface for other assistants — prepared by agent for human review

This pack is addressed to:
- the architect: ADR-F029-01 to 04 and CR-F029-01 to 08;
- the security lead: the threat model, the client-class step on every route (CR-F029-03) and the name check;
- the compliance owner: D12, D14, OI-04, OI-08, R-29-02 and PRV-29-01;
- the cost owner: D13.

Under waiver WVR-001 one person holds these roles. Prepared 2026-12-20 by the plan agent (role B04).

## 1. What you are approving

Hashes from `sha256sum`, taken after the last edit to each file (**Observed**).

| File | SHA-256 |
|---|---|
| `specs/029-assistant-interface-for-other/spec.md` (unchanged since G2) | `0e69d7cda069ee1249f85571c913921cf4d28fd423f0c2949b6947a2b2b94e5f` |
| `specs/029-assistant-interface-for-other/plan.md` | `42fd59f241647394de591437884dc06197f22990ab2ea2dc55fee7816e75e8f5` |
| `specs/029-assistant-interface-for-other/research.md` | `7f6f3cbbc4bb852f0ad9ab6ac01b912ce070e227f0b2ddc03243809df4789895` |
| `specs/029-assistant-interface-for-other/data-model.md` | `f8145ae39a367f09004d5de986f8a7d86d23cd027082381e7107ffed87e77b45` |
| `specs/029-assistant-interface-for-other/quickstart.md` | `f8e370b5350f25713d85f9a5e063e876882fd99f4eae9e3601e1b706da9b7e39` |
| `specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml` (1.0.0) | `8a9eff66344bd9ade6704e3d504ca74c10927ff9cef4df360b3671b6c548a4d4` |
| `specs/029-assistant-interface-for-other/contracts/changes-to-other-features.md` | `1b8c2a1b4bfe49b0c03a7aea15da04e105c7f8bdf52a9a109560ee43e5603fd9` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-01-interface-in-the-bff-on-f019-path.md` | `b9b0ec67068f70bf608c8da96855beb564b1a52589fa729632f4cd6d28ff8962` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-02-asking-assistant-from-the-token.md` | `08e35c537b174918ceee1244d5cf3c5dd075c7d9c716c1fb5bd90cd0854959dd` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-03-ai-query-entry-asking-assistant.md` | `3ab360dd9bc1bfbabd1f4f2dc49ac48d095b0ba8d1a3a89e27bd3baafc1242a9` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-04-name-check-as-the-user.md` | `d40ad7f6a46e04ae1140e453444fea4d7d4ac8f5dd960e3feb01a3481fbfca55` |
| `specs/029-assistant-interface-for-other/architecture/change-requests.md` | `988b053cb06e00650e070a84319d87869c286b78b3e482c9b6dab97b874c04ba` |
| `specs/029-assistant-interface-for-other/connector-specification.md` (D11) | `5b8582efd7f76ce345aba58c57b0127d804583f007130e3c0ae6a05402ee9090` |
| `specs/029-assistant-interface-for-other/mock-specification.md` (D15) | `b6492eb5c2d395a31a49698d689e7287a7f382fcde57a2b319bacbfe207da7e6` |
| `specs/029-assistant-interface-for-other/threat-model.md` (D04) | `5a3a392165b38570eaab0a2e96e56fb5099baf75d37b2397a38e418a95b640ab` |
| `specs/029-assistant-interface-for-other/privacy-assessment.md` (D12) | `abc335cf579efc00249c5d5fcdf73821288c267d18bc6d1007a8a6ae3896d806` |
| `specs/029-assistant-interface-for-other/ring-fencing-residency.md` (D14) | `653bbdf3014a540dbd7364fc7cf3724ad511a30a0f55aaafd2aa51698eeb69d4` |
| `specs/029-assistant-interface-for-other/nfr-verification-plan.md` (D05) | `8dd337e1a5f201c02e1f7288459f3b927251899e81ed2facdafa499a58fc71f8` |
| `specs/029-assistant-interface-for-other/test-strategy.md` (D07) | `a583a1e26c7dbf5bceb1f1f0ed81211e967c511fe3c4dd0bdb722d862c0c7728` |
| `specs/029-assistant-interface-for-other/cost-model.md` (D13) | `888a8b198048fc516dd2cc528e00240c815eee4b83be9e6e4d7d45e0e24d625d` |
| `specs/029-assistant-interface-for-other/checklists/spec-changes.md` | `e840577719c57a32ffa1112f7aa91a1f59608ace940648927424cf187261ba7f` |
| `docs/architecture/architecture.md` (§1 paragraph, §3 rows, section 15) | `718813538602050a184e4463ff77219e7af3f41f002b238d291c2816b3cbc617` |

The spec's Sources-used row for `review/spec-feedback-2.md` says "in the G2 pack". Its hash is **`f568bf71a300`** (G2 ruling 2; **Observed**).

## 2. Summary in five lines

- **CON-18 is a BFF route group on F-019's one checked path** (ADR-F029-01). `POST /api/v1/assistant-interface/questions` asks as the signed-in user. A reply leaves only when it is wholly `general` or `sensitive` under the fixed class rule RCL-01 to RCL-09; otherwise the caller gets `ask_in_hub` with one fixed message. A question naming a person the user may open never reaches the assistant. There is one AI query entry per question, with the final outcome.
- **The asking assistant comes from the token's `azp`** (ADR-F029-02). A new client-class step on **every** BFF route refuses a token with no client, and refuses an assistant client's token outside the interface. This is a behaviour change on all routes; no current client is affected. The hub-client list and the approved-assistants list sit in environment profile 1.5.0, which holds only the assistant client mock's identities.
- **The name check reads, as the user, only the people that user may open** and matches full names, ignoring case (ADR-F029-04). **Finding**: the hub records no alternative names (**Observed**), so only full names are matched (DEC-F029-05).
- **AI query entry**: gains `askingAssistant` and the outcome `ask_in_hub`. There is no table change (ADR-F029-03; OI-05 addressed).
- **Mock, pack and modes**:
  - the assistant client mock (SIM 5.17) reads the same contract;
  - `sys-018` grows to 20 questions with delivery markers and answer-key entries per user and test;
  - the pack moves to the next free minor version;
  - CON-18 runs in simulated mode only, and sandbox and live are refused, naming each missing condition;
  - run cost is zero, and no package is added.

## 3. Trace coverage

**Inferred** (read while writing; `check_traceability.py` was not run at plan):
- Every FR (FR-001 to FR-030), NFR-001 to NFR-004 and SC-001 to SC-013 maps to a plan component and a named test (`plan.md` "Requirement-to-design map"; `test-strategy.md` "Success criteria to tests").
- FR-022 is checked by review of the hand-off at G5. NFR-004 is deferred (P-01).

**Observed**: every test id cited in the plan documents is defined in `test-strategy.md`, checked by listing the ids.

## 4. Review results

- **Not run for F-029**: E02/E03, E04, E07, E09, E12 and E14 (DEC-F029-10). The spec's governance flags ask for E09 before G3 (MS-29). A builder does not arrange its own review, so the coordinator arranges them.
- **Not run: contract lint** (Spectral is not installed).
- **Not run: contract parse.** The parse commands needed a permission that was not granted in this session, so the YAML was checked by eye only. DEC-F029-08: the first implement task validates every new and changed contract file (T-CTRD-02). The coordinator can run a parse before approval.

## 5. Assumptions and open questions (with owners)

| Id | Item | Owner | By |
|---|---|---|---|
| Q6, Q8 | Field labels unchanged; the 20-question make-up (confirmed at G2) | Product owner | Decided at G2 |
| DEC-F029-01 | Pack version is the next free minor at the first generator task | Coordinator | Before implement |
| DEC-F029-02 to 07 | Mock identities; split of the 10 in-scope items; delivery markers; full names only (no alternative-names field exists, **Observed**); `ask_in_hub` wording; a bad body is a refused request | Architect; product owner; compliance owner | G3 |
| DEC-F029-08 | Contract lint and parse not run | Tech lead | First implement task; G5 |
| DEC-F029-09 | Seven-year rule for AI query entries not enforced anywhere (carrier F-036 proposed by F-028) | Security lead; compliance owner | F-036 spec; G7 |
| DEC-F029-10 | E02/E03, E04, E07, E09, E12 and E14 not yet run | Coordinator | Before G3 approval |
| DEC-F029-11 | **[Confirm]** How Microsoft 365 Copilot calls as the user, and what it keeps | UST architecture; security lead; compliance owner | Before sandbox |
| DEC-F029-12 | 40 tasks or fewer | Product owner | G4 |
| R-29-02 | A source title naming a person the user may not open is delivered (accepted at G2) | Compliance owner | Confirm at G3 |
| PRV-29-01 | The asking assistant's client id on the entry | Compliance owner | G3 |
| OI-02, OI-03, OI-04, OI-06, OI-07, OI-08 | As spec; OI-05 is addressed by ADR-F029-01 to 03 | As spec | Before sandbox or release |
| Assumption C-2 | Microsoft 365 Copilot licences are the client's cost | Cost owner | G3 |

## 6. Changes since last approval

This is the first G3 pack for F-029, so there is no earlier G3 approval to compare against.
- `spec.md` is unchanged since G2 (`0e69d7cda069`).
- G2 had no conditions. All five of its rulings are applied in the plan documents and are not applied in `spec.md` (`checklists/spec-changes.md`).

## 7. Agent self-check

- **Rules followed**: A1, A4, A6 and the plan list of `prompts/author-self-check.md`:
  - every principle is mapped to its gate control;
  - the architecture's §15 has a text sequence with a failure path for each new flow;
  - identifiers are spelled the same way in the plan, data model and contract;
  - each contract operation has limits, 401 and 403, 429, error bodies and `additionalProperties: false`;
  - each threat has a control and a test;
  - cost and rollback are stated;
  - versions and commands are exact;
  - every undecided item is named with an owner and a gate;
  - sources carry a path, version and hash.
- **Human-owned files changed**: none (**Observed**: changes are under `specs/029-…/`, `docs/architecture/architecture.md` and this pack).
- **Spec Kit steps skipped**:
  - `setup-plan.sh` was not runnable (permission refused); the plan was written from the governed template by hand.
  - No agent context file was updated (AGENTS.md rule).
- **Stop events**: none. **Injection suspects**: none.
- **Noted, not edited**: AGENTS.md repeats its "Connectors and mock services" section, with no conflict.
- **Checks run in this session**:

| Check | Result |
|---|---|
| `check_gate.py --feature 029 --gate G2` | **Observed** PASSED |
| `check_gate.py --baseline` | **Observed** PASSED |
| `check_gate.py --hash` (sample: `plan.md`) | **Observed**; it matches the table in §1 |
| Contract parse, lint | **not run** (DEC-F029-08) |
| build, test, lint, type check, scan | not run (plan stage; no code changed) |
| residency, graph scopes | not run (no region or scope added) |

## 8. Recommendation (the agent's recommendation, not a decision)

1. Run `/speckit.checklist`.
2. Have the coordinator arrange E09, E12, E14, E04, E07 and E02/E03 (DEC-F029-10) and a contract parse.
3. **Approve with conditions**:
   - the security lead confirms CR-F029-03, the client-class step on every route;
   - the compliance owner confirms R-29-02 and PRV-29-01;
   - every Critical or High review finding is applied before G4.

## Sources used

As `specs/029-assistant-interface-for-other/plan.md` "Sources used".

Waiting for human decision on G3.
