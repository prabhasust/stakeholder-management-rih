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
| `specs/029-assistant-interface-for-other/plan.md` | `0e94880c5321db3650516645f1fd9cf8d8309a20d4639918b902a56eb66a1399` |
| `specs/029-assistant-interface-for-other/research.md` | `6b4f8330881dccd1470dc28b09013fe2e20679a3d7e481eaa8f1d254e7ebbf57` |
| `specs/029-assistant-interface-for-other/data-model.md` | `ac040c5488ddf4ce0e0baa1cd9077d41a5752f6b137d1cf13ad65a7645ca3d0e` |
| `specs/029-assistant-interface-for-other/quickstart.md` | `cef64c5f840cd32dd99c7f5d38bb64686ec56da4f2c9ebcefadee0ec2f38a1be` |
| `specs/029-assistant-interface-for-other/contracts/assistant-interface.openapi.yaml` (1.0.0) | `d20aad324bfb28659a63d063d8e3eb27d88d3881a5474d4f5293a72253931c42` |
| `specs/029-assistant-interface-for-other/contracts/changes-to-other-features.md` | `5cc96c69c82d869aeb978d456f32c8e24b5be20a693fc46a67558ea1033171ad` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-01-interface-in-the-bff-on-f019-path.md` | `288789e9b3373134e76db1e387dbba3bc059900f7f4dc04778ce5095973c68af` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-02-asking-assistant-from-the-token.md` | `0f221e8e52c03a693bf3872b292b6669e105091ad29624d0742c36578e079b85` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-03-ai-query-entry-asking-assistant.md` | `c3f381cf1145fa7df60feefaff7195798aa6cf4e45dd3a1751d140128d5ba6e6` |
| `specs/029-assistant-interface-for-other/architecture/ADR-F029-04-name-check-as-the-user.md` | `9ad1360879424495e06a52357dd7cf3ed24143f6a8ddc47ea8a476f9d2ea2c82` |
| `specs/029-assistant-interface-for-other/architecture/change-requests.md` | `f423b3f90916b6666aa85893808acddf17babcd4a4253701c1196e7a7e7a1adc` |
| `specs/029-assistant-interface-for-other/connector-specification.md` (D11) | `6e9eaa0e547e1f93aa17f140f337187a696051ecb4078643675da05bcdf29029` |
| `specs/029-assistant-interface-for-other/mock-specification.md` (D15) | `b6492eb5c2d395a31a49698d689e7287a7f382fcde57a2b319bacbfe207da7e6` |
| `specs/029-assistant-interface-for-other/threat-model.md` (D04) | `7fb1e9491b2a43abcad9570877c08f314f4209d88f8b8f2cc6194463a4742ca3` |
| `specs/029-assistant-interface-for-other/privacy-assessment.md` (D12) | `88b55847e1a7aa1e7333005f6c2b71694a3b15254e127cd208c9d3a9d4053a03` |
| `specs/029-assistant-interface-for-other/ring-fencing-residency.md` (D14) | `28ea36005d71b798888bc801736603ef44c01e338f37600d3dccb8dcb77eb189` |
| `specs/029-assistant-interface-for-other/nfr-verification-plan.md` (D05) | `70d310e3c4c9199deec08ea3bdfbf881224ffcca1d69adbd7a0f3b5195d00c0e` |
| `specs/029-assistant-interface-for-other/test-strategy.md` (D07) | `3c22b980a1d3838daa71f8c46b9aa9743b8d4ec5d48403908b9a40e08bcf410f` |
| `specs/029-assistant-interface-for-other/cost-model.md` (D13) | `888a8b198048fc516dd2cc528e00240c815eee4b83be9e6e4d7d45e0e24d625d` |
| `specs/029-assistant-interface-for-other/checklists/spec-changes.md` | `e840577719c57a32ffa1112f7aa91a1f59608ace940648927424cf187261ba7f` |
| `docs/architecture/architecture.md` (§1 paragraph, §3 rows, section 35) | `e543bac01a3e8ff4f70d9621d2488803741d161319dcf52c1ed040551e78e191` |

**Round 1 (G3 feedback #1).** The hashes above are those of the files after the round-1 edits. The sections below are updated to match. What the round did is in `plan.md` "G3 feedback round 1" and `research.md` "Base re-check at G3 round 1".

The spec's Sources-used row for `review/spec-feedback-2.md` says "in the G2 pack". Its hash is **`f568bf71a300`** (G2 ruling 2; **Observed**).

## 2. Summary in five lines

- **CON-18 is a BFF route group on F-019's one checked path** (ADR-F029-01). `POST /api/v1/assistant-interface/questions` asks as the signed-in user. A reply leaves only when it is wholly `general` or `sensitive` under the fixed class rule RCL-01 to RCL-09; otherwise the caller gets `ask_in_hub` with one fixed message. A question naming a person the user may open never reaches the assistant. There is one AI query entry per question, with the final outcome.
- **The asking assistant comes from the token's `azp`** (ADR-F029-02). A new client-class step, built on F-039's caller rule, on every BFF route that takes a token (the two health routes carry none) refuses a token with no client, and refuses an assistant client's token outside the interface. This is a behaviour change on all routes; no current client is affected. The hub-client list and the approved-assistants list sit in environment profile 1.5.0, which holds only the assistant client mock's identities.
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

- **Ran**: E02 and E03 as independent review pass 1 (`reviews/plan-review.md`, 0 blocking, 8 worth-fixing items, all answered in round 1). They are to be re-run on the revised files.
- **Not run for F-029**: E04, E07, E09, E12 and E14 (DEC-F029-10). The spec's governance flags ask for E09 before G3 (MS-29). A builder does not arrange its own review, so the coordinator arranges them after round 1 (ruling 8).
- **Not run: contract lint** (Spectral is not installed).
- **Not run: contract parse.** The parse commands needed a permission that was not granted in this session, so the YAML was checked by eye only. DEC-F029-08: the first implement task validates every new and changed contract file (T-CTRD-02). The coordinator can run a parse before approval.

## 5. Assumptions and open questions (with owners)

| Id | Item | Owner | By |
|---|---|---|---|
| Q6, Q8 | Field labels unchanged; the 20-question make-up (confirmed at G2) | Product owner | Decided at G2 |
| DEC-F029-01 | Pack version is the next free minor at the first generator task: **2.35.0** on today's base of 2.34.0 (re-taken at round 1) | Coordinator | Before implement |
| DEC-F029-13 | Name read limits: 100 per page, stop at 50 pages or 5,000 ms, on an **ASSUMED** 5,000 people per user; a stopped read answers nothing | Tech lead; compliance owner | G3 |
| Reviewer notes (round 1) | (1) rate-limit key is the remote address, not one key for all unverified callers; (2) the 404 carries a fixed `not_found` problem, because Spectral rule API-06 fails a bodyless error; (3) a profile before 1.5.0 gets no class step and no interface | Reviewer | G3 |
| DEC-F029-02 to 07 | Mock identities; split of the 10 in-scope items; delivery markers; full names only (no alternative-names field exists, **Observed**); `ask_in_hub` wording; a bad body is a refused request | Architect; product owner; compliance owner | G3 |
| DEC-F029-08 | Contract lint and parse not run | Tech lead | First implement task; G5 |
| DEC-F029-09 | Seven-year rule for AI query entries not enforced anywhere (carrier F-036 proposed by F-028) | Security lead; compliance owner | F-036 spec; G7 |
| DEC-F029-10 | E04, E07, E09, E12 and E14 not yet run; E02/E03 re-run on this revision | Coordinator | Before G3 approval |
| DEC-F029-11 | **[Confirm]** How Microsoft 365 Copilot calls as the user, and what it keeps; and which client id each real hub caller (web app, Teams tab, any backend caller) presents, so each is on `hubClientIds` | UST architecture; security lead; compliance owner | Before sandbox |
| DEC-F029-12 | 40 tasks or fewer | Product owner | G4 |
| R-29-02 | A source title naming a person the user may not open is delivered (accepted at G2) | Compliance owner | Confirm at G3 |
| PRV-29-01 | The asking assistant's client id on the entry | Compliance owner | G3 |
| OI-02, OI-03, OI-04, OI-06, OI-07, OI-08 | As spec; OI-05 is addressed by ADR-F029-01 to 03 | As spec | Before sandbox or release |
| Assumption C-2 | Microsoft 365 Copilot licences are the client's cost | Cost owner | G3 |

## 6. Changes since last approval

This is the first G3 pack for F-029, so there is no earlier G3 approval to compare against. **Round 1 changes since the pack as first sent** (product owner feedback, `review/plan-feedback-1.md`):
- the plan was re-based on the merged base (pack 2.34.0, constitution 2.0.0 with the new P21, F-039's `azp` rule, architecture §35);
- the client-class step now extends F-039's caller rule and also covers the elevation routes; the two health routes are exempt (T-AUTH-08);
- `hubClientIds` is required in a 1.5.0 profile with no default;
- the contract declares the 404 (`NotOffered`, a fixed `not_found` problem);
- the name read has a size and stop rule (NCK-06) and its log entries are stated (NCK-07);
- the threat model has one status per case in S-02, the rate-limit threat S-05 and D-03, and "read once per request, as the user";
- the Summary says four operations in the contract, and the checks run include residency and graph scopes.
- `spec.md` is unchanged since G2 (`0e69d7cda069`).
- G2 had no conditions. All five of its rulings are applied in the plan documents and are not applied in `spec.md` (`checklists/spec-changes.md`).

## 7. Agent self-check

- **Rules followed**: A1, A4, A6 and the plan list of `prompts/author-self-check.md`:
  - every principle is mapped to its gate control;
  - the architecture's §35 has a text sequence with a failure path for each new flow;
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
| `check_residency.py` (round 1) | **Observed** PASSED: 0 region problems, 12 unrecorded locations (not SYS-018) |
| `check_graph_scopes.py` (round 1) | **Observed** PASSED: 0 problems |
| Contract parse, `$ref` check, Spectral (round 1) | **not run**: commands refused; by-eye result in `research.md` "Contract checks" |
| Test, build, lint, type check, scan (round 1) | not run: only documents and the contract changed; no code |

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
