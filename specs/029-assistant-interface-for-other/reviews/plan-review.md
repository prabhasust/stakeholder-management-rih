# Independent review: plan gate

Pass: 1

Blocking findings: 0

Reviewed against E02 (architecture plan) and E03 (security threat), `prompts/author-self-check.md` (plan and checklist), and the approved baseline, as the plan cites them. Read: `plan.md`, `data-model.md`, `threat-model.md`, `contracts/*`, ADR-F029-02 and ADR-F029-04, `architecture/change-requests.md`, `test-strategy.md`, `ring-fencing-residency.md`, `cost-model.md`, `checklists/spec-changes.md`, and §15 of `docs/architecture/architecture.md` (headings and the rollback section). I did not open ADR-F029-01, ADR-F029-03, `privacy-assessment.md`, `connector-specification.md`, `mock-specification.md`, `nfr-verification-plan.md`, `research.md`, `quickstart.md` or the G3 pack in full. This review says nothing about those files.

## First item: what changed in the spec
Nothing. **Observed:** `spec.md` hashes to `0e69d7cda069`, the G2-approved hash, and it is not modified in the working tree. `check_gate.py --gate G2` passed, with the WVR-001 note. `check_gate.py --baseline` passed. I relied on the G2 record and did not ask for a G2 pack. The five G2 wording rulings are applied only in plan documents (`checklists/spec-changes.md`). That is correct, because editing the spec would make G2 stale.

The recorded hashes I re-computed match: G2.yaml `97adbe359aad`, spec-feedback-2 `f568bf71a300`, clarifications-pending `4d033b6e5b54`, and the pre-change `docs/architecture/architecture.md` at HEAD `771d4b5c764b`. The working-copy architecture file now hashes differently (`718813538602`), as expected after the §15 edit.

## Blocking
None. Nothing found would build the wrong thing, weaken a control, or leave a decision unmade. The open decisions are named, owned and not marked satisfied.

## Worth fixing
1. **Health routes and "every route" (`data-model.md` §2 IFC-04; `test-strategy.md` T-AUTH-04, T-AUTH-05; spec FR-023).** `server.ts:531-532` answers `/health/live` and `/health/ready` before any sign-in check. They carry no token. The plan says IFC-04 applies to "every route" and T-AUTH-05 expects 401 on "every route". Both cannot hold for health routes. Fix: state that the two health routes are exempt (and that the interface's `listOperations` only lists them). Make T-AUTH-04 and T-AUTH-05 name the exemption, so a task writer does not make health routes demand a token.
2. **Hub-client default and the Teams tab (`data-model.md` §7; ADR-F029-02 consequences).** The default `hubClientIds = [webClientId]` rests on "the web client, which the Teams tab also uses". The "Observed" in the plan covers only the simulated fixture and the identity mock, which sets `azp` to the web client (`token-claims.ts:54`). With an assistant-token rule that refuses any other GUID on every route (CR-F029-03), a real tab that signs in through Teams single sign-on could present a different `azp`. The hub would then lock out its own users. DEC-F029-11 does not cover this. Fix: add a `[Confirm]` item. Check which client id each real hub caller presents (web app, Teams tab, any backend caller) before the first sandbox run, and put every hub client on `hubClientIds`. State that CR-F029-03 is a behaviour change for any real caller.
3. **Contract: the 404 is not declared (`assistant-interface.openapi.yaml`).** Prose and T-WRITE-02 give "any other method or path under the prefix → 404 with no body". Neither operation lists a `404`, and `Problem.status` excludes it. T-CTR-01 ("every reply validates against the contract") would then reject the interface's own refusal. Fix: add a bodyless `404` response, or say that the 404 is outside the contract and excluded from T-CTR-01. Also note `minLength: 1` and trimmed length. The schema cannot express "counted after trimming", so the test must carry that rule (IFC-08).
4. **Contract was not parsed or linted (DEC-F029-08).** The plan says so honestly and does not mark GTE-ARCH-03 passed. I could not parse it either (the command needed a permission this review did not have), so I read the file by eye only. It looks well formed. Fix: a person runs a YAML parse, a `$ref` check and Spectral before approving, or approves knowing T-CTRD-02 is the first implement task.
5. **The name read at production size (`ADR-F029-04` consequences; `plan.md` "Performance").** "One paged read of 106 people" is a pack figure. In production, every interface question reads every `person` name the user may open. The plan says only that the gateway's time limit applies. Fix: state the expected maximum person count, whether the read counts against the 30 s target (NFR-PERF-05), and a stop rule (503 if it exceeds N pages). Also say whether this read writes access-log entries per person (the F-006 restricted-read rule), so that T-NAME-02 and T-LOG-01 counts are not surprised.
6. **Threat model gaps for E03 checks 6 to 8.**
   - S-02 ("no `oid` of a hub user, or no hub role → 401 or 403") does not say which. T-AUTH-01 should name one status per case.
   - There is no threat or test for the IFC-02 rate limit running before the token check. Say what the "per-client" key is when no verified client exists yet.
   - The "listed" service identities are right (none new, F-006 and F-008 existing writers). One line saying "read once per request, as the user" in the threat model's Elements table would make that checkable.
7. **Reviews still open (DEC-F029-10).** E09 (MS-29 asks for it for SYS-018), E12, E14 and E04 are marked "before G3 approval" and open. This review covers E02 and E03 only. The coordinator should arrange the others or the approver should accept them being deferred to G5.
8. **Small:** the plan Summary says "two operations" and the contract's `OperationList` has four (it adds the health checks). Align the wording. `AGENTS.md` says A6 status lines use `graph-scopes` and `residency` checks, and the plan's "Checks run" lists neither. Plan stage, so low value.

## Assumed defaults for the approver
Each of these is a **Proposal** or **Decision** the plan marks, and approving G3 confirms it. None contradicts an approved source, weakens a control or adds scope.

| Item | Default | Note |
|---|---|---|
| DEC-F029-01 | Pack version = next free minor at the first generator task (2.11.0 if none merged; 2.10.0 observed) | Matches FR-021 |
| DEC-F029-02 | Mock identities `…c1`/`c2` approved; `…c8`/`c9` unlisted | Test fixtures only |
| DEC-F029-03/04 | 6 `answered`, 3 `ask-in-hub-*`, 1 six-week item; at least 2 `general` and 2 `sensitive` markers | Meets FR-017 minimums |
| DEC-F029-05 | Full-name match only (no alternative-names field exists) | Spec limit OI-08 |
| DEC-F029-06 | `IMSG-ASK-IN-HUB` wording | Plain English |
| DEC-F029-07 | A body that is not exactly `{question}` gives 400 and no AI query entry | Consistent with FR-015 and FR-030 |
| DEC-F029-12 | 40 tasks or fewer | Coordinator's cap |
| Profile 1.5.0 | Two lists in the profile, absent means fail closed | Applies G2 ruling 1; departs from FR-023's "identity mock" wording by an approved ruling |

## Checked and found sound
- **Requirement coverage (E02-1):** the requirement-to-design map covers FR-001 to FR-030, NFR-001 to NFR-004 and SC-001 to SC-013, each with a named test. Every test id used in the map exists in `test-strategy.md`. Each test states a pass and a fail.
- **Constitution Check (E02-2, -11):** 20 principles, each mapped to a gate control. Every `GTE-…` id used exists in `gate-catalogue.yaml` (I listed all 27 ids). P5 is honestly "not run", P13 is "not applicable" with a reason, and no principle is passed by narrative. No waiver is needed or claimed.
- **No new technology (E02-3, -10):** no package or service. The Simplicity check lists each addition with its requirement and the simpler option rejected. The radar entry cited exists.
- **Boundaries (E02-7, -8):** one inbound connector (CON-18), a mock for it, no direct call (the table is empty and says why), no new Graph scope, and no stored business records. SYS-018 in the catalogue matches the plan: `data_classes ["general","sensitive"]`, `residency "<must be Australia>"`, `status "not_approved"`, mock "SIM 5.17 assistant client".
- **Residency (E02-9):** every component has a recorded location. The one unknown (SYS-018) blocks sandbox and live by setting (FR-026), and a non-Australia value refuses start in every mode.
- **Cost and rollback (E02-4):** run cost is a stated zero with the reason. Cost owner, class and the spend-cap carrier (F-034) are named. Rollback is a single revert with no migration, and the partial-rollback caveat is stated.
- **Architecture document (E02-6, self-check):** §15 exists with context, containers, boundary B7, processing locations, six sequences "each with its failure path" and rollback. Not read in full.
- **Consistency:** outcome names, IFC/RCL/NCK ids, message texts and the `ask_in_hub` body shape agree across `plan.md`, `data-model.md`, the contract and `changes-to-other-features.md`. The contract's message enum matches data-model §3 text for text. The "bad data" wording in the spec is F-019's own name for its 400 `bad_request`, so DEC-F029-07 and the contract are consistent with it.
- **Security design (E03):**
  - Asking assistant comes from the verified token (`azp` or `appid`), never a header or body, and undeclared properties are refused before use.
  - Assistant tokens work on the interface only (IFC-04, tested against the full route table).
  - The approved list is profile-only and fails closed.
  - The reply class can only raise, fails closed (RCL-09), and runs after F-019's source check.
  - The name read is as the user, with no service identity.
  - The `ask_in_hub` body is fixed and no body echoes the question.
  - The filter test judges from the answer key and must fail with the class step stubbed (T-LEAK-04).
  - The mock is guarded against use outside simulated mode.
  - Residual risks R-29-01 to R-29-04 are owned.
- **Threat coverage (E03-1, -2, -5, -9):** STRIDE for each element, LINDDUN for the new flow, OWASP LLM items with a not-applicable stated, and connector and mock threats. Each has a control and a test with a pass and a fail. Every entry point named (B7, the profile, the mock tokens) is covered.
- **Change requests:** CR-F029-01 to 08 are additive with exact deltas. The one behaviour change (CR-F029-03) is called out. No `package-lock.json` change is claimed and no dependency is added (**Inferred** from the plan; not diffed, since no code is changed at this stage).
- **Human-owned files:** the working tree shows no change to `AGENTS.md`, `governance/**`, `prompts/**` or `.github/**` beyond the new untracked feature files and the `docs/architecture/architecture.md` edit, which the plan stage is told to make.
- **Sources:** each artefact ends with a Sources used table of path, version and a 12-character hash. The hashes I re-computed match.
