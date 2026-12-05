# Independent review: plan gate

Blocking findings: 1

Pass: 1. Reviewed against `governance/prompts/reviews/E02-architecture-plan-review.prompt.md` and `E03-security-threat-review.prompt.md`, and the "Plan and checklist" list of `prompts/author-self-check.md`. Reviewer: an independent run, read-only. The only file this run wrote is this review.

**Gate chain (Observed, 2026-12-05).** `check_gate.py --baseline` passed. `check_gate.py --gate G2` reports G2 **STALE** because `spec.md` changed after approval. That is the expected plan-stage case. G3 was not checked because it is the gate under review.

**What changed in `spec.md` since G2 (first item, Observed).** `git diff 12058fe 78b2181`: the approved file (`af7864da241b`, confirmed in commit `12058fe`) and the current file (`0f1ecf3d97a7`) differ in exactly the four places listed in `checklists/spec-changes.md`:
1. the Status line;
2. FR-028: the seed build also fails on the phrase of a canary inside a hidden field;
3. FR-029: a canary inside a hidden field is covered by citing its record;
4. the Sources rows (review pass 5, the G2 record).

These changes apply the G2 approval note. No requirement was loosened. The person re-approves `spec.md` at this gate.

## Blocking

- **`plan.md` DEC-F019-05; `architecture/ADR-F019-02` "Decision"; `data-model.md` §10.1 SCK-02 and SCK-03; `docs/architecture/architecture.md` §10.4 S2; `test-strategy.md` T-SCK-03: the plan reverses an approved spec decision.**
  - **What the spec says.** Edge case "A source that was deleted or archived…", Story 2 scenario 6, FR-004 and SC-012 all say a source that "no longer exists" or was "deleted" is withheld as `withheld_unapproved_source` with **0** AI permission test failure alerts. This is A-12, applying SF1 item 7, confirmed in writing by Decision SF3 and approved at G2.
  - **What the plan says.** It decides "not found as the user = access failure", which gives `denied` plus the alert. SCK-03 does the same for a document 404, and SharePoint documents really can be deleted. S2 draws it ("404 (hidden or missing) → denied").
  - **What the tests miss.** T-SCK-03 lists the archived record but silently drops the "deleted record" case that SC-012 requires. Built as planned, SC-012's deleted-record check would fail: one alert instead of 0.
  - **Why it is blocking.** The reasoning is defensible: F-006 answers "hidden" and "missing" the same way, so failing closed is the safe side. But under A4 rule 4 and the order of authority, a plan may not choose between itself and an approved spec. `spec-changes.md` does not list this. The G3 pack §8 presents it only as "attention needed", not as a change to an approved requirement.
  - **Fix.** Either (a) the product owner and security lead decide to keep DEC-F019-05. Then FR-004, the edge case, Story 2 scenario 6, SC-012 and A-12 are changed in `spec.md` and listed in `checklists/spec-changes.md` for re-approval at this gate, and T-SCK-03 and SC-012's mapping are updated. Or (b) the plan keeps the spec. Then it states how a deleted record or document is told apart from a hidden one, for example a check of the citation against the seed or store by the service identity that returns only "exists / does not exist", with its own threat row. It also adds the "deleted record" and "deleted document" cases to T-SCK-03.

## Worth fixing

- **Before approving (approver precondition, not a plan defect).** E09 has not run. That is the OWASP LLM review, SC-25.
  - `spec.md` line 504 (governance flag) and `plan.md` "Decisions and waivers" row E09 both say it is due **before G3 approval**.
  - The plan records this honestly. The person should arrange E09, and E12 for the connector specification, before approving.
  - This review covers E02 and E03 only.
- **The connector's `unauthorised` and `forbidden` failures have no outcome at the BFF.**
  - Where: `data-model.md` §1 and §2; `contracts/assistant-port.md` case table (401/403 from the assistant); `connector-specification.md` §7.
  - These are the assistant refusing the user's delegated token, for example an expired on-behalf-of token, or a user not allowed to invoke the agent.
  - The outcome list (§1), S1's failure paths and the BFF contract say nothing about what the caller then receives or what the AI query entry records.
  - The implementer will have to invent it. Passing a 401 through would look to the web app like the *hub* sign-in failing.
  - Fix: add a §1 row. The likely mapping is `ai_unavailable` (200) with `aiOutcome` `ai_unavailable`, or a 503 problem, with no hub 401/403. Add a test, for example by extending T-FLT-*.
- **FR-007 says "every question… refused… exactly one AI query entry", but the plan gives some questions none.**
  - Where: `data-model.md` §1 last paragraph; `architecture.md` S1 failure paths.
  - A question refused with 401 (no token), 403 (no hub role) or the BFF's own 429 rate limit gives no AI query entry. It gives only F-006's refusal entry.
  - SC-010 ("Every question gives exactly 1 AI query entry") would be read as failed for these.
  - Fix: either state this as a named decision (it is reasonable that no valid question exists before sign-in and role checks) and point SC-010's test at the questions that pass those checks, or write the entry.
- **Contract `AnswerSource` does not require the identity fields of its kind.**
  - Where: `contracts/assistant-bff.openapi.yaml`, `AnswerSource`.
  - FR-003 requires each source to name the record (kind **and identifier**) or the document. In the contract, `table`, `recordId`, `driveId` and `itemId` are all optional, with no `if kind = record then required [table, recordId]` rule. A record source with no id would validate.
  - Fix: add the same `allOf` / `if` / `then` that `assistant-seed.schema.json` uses for `backend`.
- **The plan, data model and seed schema list different source fields.**
  - Where: `data-model.md` §6 source fields; `contracts/assistant-seed.schema.json` `$defs.source`.
  - The schema allows a `title` on each seed source. §6 does not list it.
  - Fix: add it to §6, saying it is the non-hidden display name, or remove it from the schema.
- **`FILTER-013` adds fields that no change request covers.**
  - Where: `data-model.md` §8.
  - The plant is given `field` and `marker`. The existing filter plants in `data/synthetic/generated/plants.json` hold only `content`, `itemId`, `plantId` and `targetConId` (Observed).
  - CR-F019-03 widens the reconcile rules but does not mention a change to the plant shape (`data/synthetic/test-plants.ts`).
  - Fix: say where the marker is held (on the plant, or only in the records seed) and, if the plant shape changes, add it to CR-F019-03.
- **The threat model has no row for the on-behalf-of token handling.**
  - Where: `threat-model.md`, boundary B2.
  - The BFF exchanges the user's token for a Power Platform API token in sandbox (F-004 `storeTokenFor` pattern, OI-01). No row covers:
    - token audience or confusion;
    - how long the exchanged token is cached, and where;
    - the BFF's confidential-client credential used for the exchange.
  - `connector-specification.md` §4 says "No secret". That is true of the connector, not of the exchange.
  - E03 checks 3, 6 and 7.
  - Fix: add a STRIDE row with its control and a test or a sandbox-only check named for the person.
- **The Constitution Check omits a G3 control.**
  - Where: `plan.md` Constitution Check, P6.
  - `GTE-SEC-03` (threat model covers each trust boundary, stage G3, `gate-catalogue.yaml`) is not listed. P6 cites only SEC-01, SEC-02 and SEC-04, which are G5 controls.
  - Fix: add GTE-SEC-03 with `threat-model.md` as its evidence.
- **The G3 pack overstates the G2 result.**
  - Where: `governance/packs/019-assistant-connector-and-ai/G3-pack.md` §4.
  - It says "Observed: `check_gate.py --gate G2` … passed". Run now, G2 is STALE, because `spec.md` was edited in this stage.
  - Fix: say that G2 passed before the spec edit and is now STALE for the listed changes, to be re-approved at G3.
- **DEC-F019-07 accepts a mode for any canonical field.**
  - Where: `plan.md` DEC-F019-07; `data-model.md` §4.
  - FR-019 speaks of "each AI-enabled field". Accepting any `(table, column)` pair is wider than the spec, including hidden fields such as notes. It is harmless now, because nothing reads modes for those fields.
  - Fix: confirm this is intended, or limit it to A-06's capture fields plus a settings list.
- **Contract lint has not run.**
  - Where: `plan.md` P5 / DEC-F019-11.
  - GTE-ARCH-03 is a G3 control. Its pass condition ("passes lint") is not met at G3. This is recorded honestly, follows F-007's precedent, and has an owner and a G5 date.
  - The contract files were not even parsed in the author's session (G3 pack §4). This reviewer read all four by eye and found no syntax problem, but did not run a parser.
  - The approver accepts this gap knowingly.

## Checked and found sound

- **E02-1. Every FR and NFR maps to a design element.** The requirement-to-design map covers FR-001 to FR-034 (FR-020 withdrawn) and NFR-001 to NFR-004. Every SC maps to tests (`test-strategy.md`).
- **E02-2 and E02-11. Constitution Check.**
  - All 20 principles are listed with `GTE-…` controls, or "no catalogue control" where none exists.
  - Conditions are not passed (P6, P7, P9, P12, P14), and P5 is marked NOT RUN.
  - No breach, so no waiver is needed.
- **E02-3 and E02-10. Technology.**
  - No new package: `node:https`; Copilot Studio is `adopt` on the radar.
  - Five ADRs with real alternatives. ADR-F019-01 rejects Direct Line and the SDK. ADR-F019-03 explains the IA-07 deviation: a queue would store question text, against FR-006 and NFR-ARC-01. It is recorded for the architect.
- **E02-4. Cost, run and rollback.** Run cost is zero, with the reason (sandbox is blocked by A-11). The class, the cost owner and the rollback are all stated, including the consequence for seeds and pack moving together.
- **E02-5. Simplicity.** The Simplicity check ties every addition to an ID. There is no cache, queue, hub table, SDK or screen.
- **E02-6. Architecture views.** `docs/architecture/architecture.md` §10 has context, containers, six trust boundaries, data flows, and six text sequences each with failure paths. They use catalogue IDs (SYS-009, CON-11, CON-08, CON-05, SYS-011).
- **E02-7. Integration.** Every touchpoint names its connector, pattern and IA-01 row. There are no direct calls (NFR-INT-06). CON-11 has a connector specification and a mock specification.
- **E02-8. Custom code.** It stays in the BFF, the connector and the mock. No copy of records is kept, and titles and links come from the hub's own reads.
- **E02-9. Processing location.** Each component has a recorded location. SYS-009 is unknown, and sandbox and live are refused until it is recorded (FR-015, T-MODE-03).
- **E03-1 and E03-2. Threats and controls.**
  - STRIDE covers E1 to E8 and boundaries B1 to B4 (except the gap above).
  - A LINDDUN table covers the new flows.
  - OWASP LLM items are mapped, and each threat has a control and a test with pass and fail conditions.
- **E03-3 and E03-7. Least privilege.** The port refuses a `service` identity, and every source read and setting read is made as the user. The only service identities are F-006's and F-008's existing create-only writers. The delegated permission is proposed for the register and not used until it is approved (DEC-F019-04 open, `CON11_PERMISSION_APPROVED=false`).
- **E03-4. Secrets, logging and location.**
  - The event and the access-log entry carry no text field.
  - The `detail` keys used (`step`, `door`, `requestId`, `rows`, `permissionTest`) are on F-008's list. `aiOutcome` and `ai-query` are added to F-006's schema by CR-F019-02.
  - `recordTable: "assistant_question"` matches both F-006's and F-008's table patterns.
  - I checked all of this in `packages/canonical-model/schemas/access-log-entry.schema.json` and `packages/security-domain/src/events/security-event.ts` (Observed).
- **E03-6. The browser.** It holds no secret. No web-app code is added.
- **E03-8. Authorisation on the server.** It is checked on every route. The hub-administrator-only changes have refusal tests (T-CTL-03 and T-CTL-06). All roles may view `configuration`-class rows, so a non-administrator can read `ai.enabled` as themselves (Observed `packages/access-model/role-rights.ts`, `kind-classes.ts`). Failing closed will not switch AI off for ordinary users.
- **E03-10. Mock tokens.** The mock accepts only mock JWTs plus the run credential (AST-01, T-MCK-02). It is a separate folder, excluded by dependency rules and absent from the inventory (T-MCK-09).
- **Plants and identifiers.** `FILTER-013` does not clash with any existing plant: the 2.5.0 plants end at `FILTER-012`. `ACCESS-019` currently uses mock personas, so the re-map (A-08) is needed. Field-mode path patterns match the canonical `TABLE_NAMES` and field spellings (`packages/canonical-model/types.ts`).
- **G2 carry-ins.** They are applied: FR-028 and FR-029 in the spec, SB-03 and T-SEED-02 in the plan.
- **Pack hashes.** The hashes in G3-pack §1 for `plan.md`, `data-model.md`, `test-strategy.md`, `threat-model.md`, `assistant-bff.openapi.yaml` and `architecture.md` match the files (Observed).
- **Human-owned files.** None was changed by this run apart from the gate pack, which agents may write. The G2 record in commit `3858eeb` is the person's approval captured by a driver snapshot.

### Assumed defaults and proposals the approver confirms by approving G3

| Item | Default proposed | Note |
|---|---|---|
| DEC-F019-01 | Pack 2.5.0 → 2.6.0, all 25 seeds re-derived | A-04 |
| DEC-F019-02 | Four fixed test users (A-13) | Observed in 2.5.0 |
| DEC-F019-03 | ACCESS-019: user 1 sees it, user 3 does not; also routed to SYS-004 | A-08 |
| DEC-F019-05 | Not found = access failure | **Contradicts approved FR-004 and SC-012; see Blocking** |
| DEC-F019-06 | Attempt 20 s (test 8 s), budget 28 s, 1 retry, breaker 5 / 30 s, ≤ 2,000 characters, ≤ 50 sources, answer ≤ 20,000 characters | — |
| DEC-F019-07 | Mode accepted for any canonical field | Wider than FR-019; see Worth fixing |
| DEC-F019-08 | Mock on loopback 3445 | — |
| DEC-F019-09 | Document link uses F-024's route shape as a working value | — |
| DEC-F019-12 | Answers composed by template; six-week answer computed | — |
| P-01, P-02 | No text in the mock status view; 90% within 30 s measured over the seeded set | — |
| ADR-F019-03 | The IA-07 deviation | For the architect |

Verdicts:
- E02: Not ready — 1 critical (the deleted-source conflict).
- E03: Ready for human decision once the blocking item is settled.
