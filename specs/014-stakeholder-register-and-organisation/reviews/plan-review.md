# Independent review: plan gate

Pass: 1

Blocking findings: 3

Reviewed against E02 (architecture plan review) and E03 (security threat review), and the "Plan and checklist"
items of `prompts/author-self-check.md`. Inputs: `plan.md`, `research.md`, `data-model.md`, `quickstart.md`,
`contracts/*`, `architecture/ADR-F014-01..06`, `architecture/CR-F014-01..05`, `threat-model.md`,
`nfr-verification-plan.md`, `test-strategy.md`, `connector-impact.md`, `privacy-assessment.md`, `cost-model.md`,
`ring-fencing-residency.md`, `checklists/*`, `docs/architecture/architecture.md` §10, the G3 pack, and `spec.md`
as it now stands.

**Gates before G3 (Observed this session).** `check_gate.py --gate G2` reports G2 **STALE** because `spec.md`
changed after approval. This is expected: the G2 record's notes tell the plan stage to write decisions 1 to 4 into
`spec.md`. Approving G3 re-approves the spec. `check_gate.py --baseline` passed. F-013 (`e9a8e7f`) and catalogue
commit `8d1e204` are ancestors of HEAD, so both G2 conditions are met. SYS-006 `acts_as` names the directory-sync use.

**What changed in the spec since G2 (first item, as the review prompt requires).** I compared
`git diff d66aa01 -- spec.md` with `checklists/spec-changes.md` SCH-01 to SCH-18. Every changed line appears in the
list, and nothing outside the list changed: Clarifications (new G2 session), Terms ("top organisation"), Story 2
sc. 9, Story 3 sc. 9 and 10, Story 7 sc. 5, FR-006, FR-008, FR-012, FR-014, FR-020, FR-023, FR-030 items 5 and 10,
FR-031, SC-002, SC-003, SC-007, A-08, the Scope coverage rows FS-REG-05 and FS-REG-06, the Actors rows and the A-08
assumptions row. The spec and plan hashes in the G3 pack (`d1ddc8a81d96…`, `919307337d2a…`) match the files.

## Blocking

- **`data-model.md` §5 `engager_names_self_only`; `contracts/register-bff.openapi.yaml` `createPerson` and
  `createOrganisation` descriptions; `contracts/register-screens-ui.md` UI-04 ("for a user without an `any` create
  grant it is read-only").** The plan lets an SRIH Relationship Owner, whose create grant is `any`, name *another*
  user as primary owner when creating a stakeholder. Only the Engager is refused. FR-012, as changed under G2
  decision 4, says only a user whose update right covers the stakeholder by scope "MUST be able to **assign** or
  change its primary owner", and that "an SRIH Relationship Owner ... MUST be refused". FR-014 ("the creating user
  MUST be that primary owner unless they name another"; only the Engager is restricted) reads the other way. The
  spec is ambiguous, and the plan resolves it without saying so. No decision, refusal reason or test covers the case:
  TS-18 tests only the Engager. As designed, a Relationship Owner can create a stakeholder owned by someone else and
  then cannot edit it (edit is `owned-stakeholder`). **Fix:** add a named decision (product owner) with a
  recommendation. The recommendation is that naming anyone but oneself at create needs the same "edit by scope"
  grant as `changePrimaryOwner`, which matches FR-012's "assign". Then apply it in data-model §5, both create-door
  descriptions, UI-04 and TS-18 (add the Relationship Owner case). If the person decides the other way, record that
  FR-012's "assign" does not cover the create step.

- **`data-model.md` §4 (`nearestVisible`, `visibleTop`); `docs/architecture/architecture.md` §10.4 S4
  ("listAbove(organisation)"); `register-bff.openapi.yaml` `DuplicateCheckRequest.organisation`, `PersonCreate.organisation`,
  `PersonChange.organisation`; `ring-fencing-residency.md` FR-020 point 2.** The `organisation` id that
  `checkDuplicates` uses comes from the caller. §4 maps an id the user may not open to "the nearest organisation above
  it the user may open", by calling `listAbove` on that id. Suppose a caller sends the id of a hidden unit with a
  name known to exist under some visible top organisation. A match tells them the hidden unit exists and where it
  sits in the hierarchy, which an unknown id would not. That is an existence and placement oracle against FS-ACC-04,
  FR-009 and FR-020. D14 point 2 states that "the only identifier of a hidden organisation the backend can hold is a
  raw value on a visible row", which is not true for request inputs. The plan handles the `listStakeholders`
  `organisation` filter correctly ("an organisation the user may not open gives an empty page") but does not handle
  the duplicate check or the person create and update doors: `BadRequest` names "a hidden parent" only, with no rule
  that a hidden organisation and a missing one get the same body. TS-12 and TS-24 have no such case. **Fix:** in
  data-model §4, state that every organisation id taken from a request is first read as the user, and that a hidden
  id is treated exactly like an unknown id. For the duplicate check that means no "same organisation" matching, with
  a reply identical to an unknown id. For create and update person it means a 400 naming `organisation` with the
  same body as for a missing id. Then correct D14 point 2, add the threat to T-03 in `threat-model.md`, and add the
  case to TS-12 and TS-24.

- **`register-bff.openapi.yaml` `HistoryEntry` (all fields `x-data-class: security`), `getStakeholderHistory`;
  `threat-model.md` P-04 ("class security"); `data-model.md` §1 note on `security`.** The approved
  `governance/standards/data-classification-privacy-standard.md` (v2.4.0, "Handling by class") says `security`
  data is "Shown in UI: Compliance reviewers". F-005 classed the change history `security`. The plan shows it to
  every business user who may open the stakeholder, and the compliance reviewer holds no business view right (F-006
  `role-rights.ts`). The spec requires users to see some history (FR-021, Story 5 sc. 5: "the record's change history
  shows the earlier name"; FR-012: ended assignments "visible on the record as history"; Story 3 sc. 9). So two
  approved sources conflict, and the plan chose one side without raising it (A4 rule 4). **Fix:** raise it as a
  named decision for the compliance owner (G02), with options. (a) The register's history view projects business
  fields (owner names, earlier name, dates) at their own classes (`general-personal`, `public`), while the raw
  audit stays `security`. (b) Restrict the history door to the compliance reviewer and meet FR-021 and FR-012 from
  the assignments table and a stored earlier-name field. Record the outcome in plan "Decisions and waivers" and in
  the contract's `x-data-class` values.

## Worth fixing

- **`register-bff.openapi.yaml` `PersonCreate` / `createPerson` description; `test-strategy.md` TS-14.** `PersonCreate`
  has no `personType` property and sets `additionalProperties: false`, so a request carrying `personType: internal`
  gets a 400 for an unknown field. The door description and TS-14 promise a "403 `not_allowed`" (FR-011,
  CR-F014-04) instead. Fix: either add `personType` (enum `external`, `internal`) and refuse `internal` with 403
  `directory_owned`, or change the description and TS-14 to the 400.
- **`threat-model.md` T-13 versus `TreeView`/`TreeNode` in the contract.** T-13's control reads "tree ≤ 500 nodes
  per reply, then 'more' through the people door". The contract caps only each node's `children` at 500. It has no
  total-node cap and no `more` flag, and the people door returns people, not organisations. Fix: add a total cap and
  a truncation flag to `TreeView`, or restate the control.
- **`nfr-verification-plan.md` NFR-001 budget row.** Store-call budgets cover the list page (≤ 6) and the person page
  (≤ 8) only. The organisation page is not budgeted. Its roll-up over every person of the organisation and its
  visible units (A-06) uses `whereIn` with at most 100 values, so its call count grows with the number of people.
  For "ACT Government" that is nearly the whole register. Fix: state the organisation page's budget and how the
  roll-up stays bounded, or carry it to F-036 by name.
- **`data-model.md` §3.** The "Name mapping, contract ↔ store" paragraph sits in the middle of the views table, so
  the `TreeView`, `HistoryEntry`, `DuplicateMatch` and `ReferenceValue` rows render outside it. Move the paragraph
  below the table.
- **`CR-F014-01` "Vendor facts to confirm".** It says that if `Above`/`Under` does not trim as assumed, "the tree and
  duplicate doors stay refused, see plan 'Decisions and waivers'". The plan's table has no such fallback, and
  ADR-F014-04 and D14 point 5 say the doors under-report instead. Fix: choose one fallback and state it in all three
  places, with OI-F014-01.
- **`threat-model.md` STRIDE table.** There is no row for the reference-value write doors (`addReferenceValue`,
  `changeReferenceValue`: a non-administrator writing configuration, elevation). TS-29 tests the refusal, so add the
  threat row that points to it. (Add the input-id oracle under the second blocking finding as well.)
- **`plan.md` Constitution Check P5 (Open).** No tool has parsed the 20-operation contract or resolved its
  cross-file `$ref`s into F-006 and F-013. The author's parser needed a permission, and this review could not run one
  either. The approver is approving a contract that has not been checked. TS-01 is the first task, which is
  acceptable, but say so in the approval.
- **`register-screens-ui.md` UI-05.** "The user picker searches internal people", but `OwnerRequest.user` needs a
  hub-user id, and no register door filters by `personType` or returns `hubUser` (`StakeholderCard` has no such
  field). Fix: name the door and the field the picker uses.
- **`register-bff.openapi.yaml` `addSecondaryOwner`.** It lists `412 Conflict` but takes no `If-Match`. Fix: say when
  412 occurs (for example, a concurrent add of the same user) or remove it.
- **`data-model.md` §5 `steward_only`.** The confirm rule tests a role name (`data_steward`), while F-006's
  `role-rights.ts` header says "code ... never branches on a role name" and R-03 rejects a role-name list under P3.
  FR-025 names the role explicitly, so this is **ADVISORY**: record why a role check is used here, or carry the
  right through F-006's matrix by CR.
- **`research.md` R-14** cites "threat T-05" for duplicate timing; the timing threat is T-04. **R-15** says the
  records seed has 7 accounts, while spec A-01 says 6 organisation rows. Align them.
- **`ring-fencing-residency.md` (D14).** FR-020 requires D14 to *confirm* before G3. The document is an agent draft
  ("Confirmation is the compliance owner's and security lead's at G3"; OI-F014-07). The approver must record that
  confirmation explicitly when approving, after the second blocking finding is fixed. Approval alone does not cover
  it.

### Proposals the approver confirms by approving (none marked "assumed - pending review")

| ID | Default proposed | Contradicts a source? |
|---|---|---|
| DEC-F014-05 | Organisation type and status as `srih_category` rows; seed statuses "Active", "Inactive" | No (FS 5.2 names no values) |
| DEC-F014-07 | Roles seen counts links (two links, same role, same interaction = 2) | No (FS-REG-04 "links") |
| DEC-F014-08 | Accept duplicate-check timing residual, no padding | No; security lead's call |
| DEC-F014-10 | Internal person: `department` → `branch`, no `organisation` | No |
| DEC-F014-11 | Message wording UI-04, UI-06, UI-07 | No |

## Checked and found sound

- Requirement-to-design map: every FR-001 to FR-033, NFR-001 to NFR-003 and SC-001 to SC-012 maps to a component and
  a TS row (E02-1).
- Constitution Check: all 20 principles are listed with GTE controls or a stated "none in catalogue". P5 is
  honestly Open, and the open DECs and OIs are not marked passed (E02-2, E02-11).
- No new package, service or technology (P15). The schema change (organisation `verified`/`source`) has ADR-F014-06
  and a CR. Each ADR lists real options (E02-3, E02-10).
- The Simplicity check lists each addition with its requirement and a simpler option (E02-5, E02-10).
- Cost: zero licence and zero cloud cost, with reasons; cost owner named; class proposed. Rollback is stated per CR
  and for the feature (E02-4).
- Integration table: each touchpoint names SYS, CON, pattern, matrix row, mock and contract. There are no direct
  calls (NFR-INT-06). Both changed connectors change with their mocks, and the five fault modes are listed per new
  operation (E02-7, P18).
- Custom code keeps no record; records live in Dataverse via CON-08 (E02-8, P20). Processing locations are
  recorded. SYS-001's residency placeholder is the pre-existing REG-002, not introduced here (E02-9).
- Architecture §10 has context, containers, trust boundaries B1 to B4, flows, and five text sequences, each with a
  failure path (E02-6, P17).
- Rights logic: `mayChangePrimaryOwner` = F-006 `edit` allowed plus an `edit` grant with condition `any`. I checked
  this against `packages/access-model/role-rights.ts`: only S&E Lead and Data Steward hold it, which matches G2
  decision 4. Archive maps to F-006 `delete`, held only by S&E Lead and Data Steward (FR-022). The Engager's create
  "own" on proposed facts enforces self-only naming. Moving "own" rights through `responsiblePerson` matches
  `decide-action.ts` (FR-013).
- CR-F014-04 puts the internal-people "read but not change" rule in F-006's one decision, as G2 decision 1 requires,
  and reuses the existing `hub-wide` scope. No new scope is defined.
- Directory-sync identity: its own call context, an upsert with no read, RS-18's refusal list, refused to user
  tokens, listed in SYS-006 `acts_as` and P6, and no new Graph scope. Updating the `Directory.Read.All` reason is
  tracked as OI-F014-02 before G5 (E03-3, E03-7). The on-demand trigger is the local scenario engine and adds no
  HTTP route, so there is no new inbound entry point (E03-9).
- Concurrency: the change set is serialised on the stakeholder's version. TS-16 has observable pass and fail
  criteria.
- Contract completeness: every operation lists 400, 401, 403, 429 and 503 (plus 404 and 412 where they apply), with
  `additionalProperties: false`, length and item limits, a 404 that is the same for missing and hidden records, a
  rate limit with Retry-After, `no-store`, and POST for search (E03-6, E03-8). 9 read + 11 write = 20 operations,
  as the plan says.
- Mocks cannot pass for real systems: the new persona is simulated-only (T-18, TS-32), and the sandbox evidence is a
  person's (E03-10).
- Privacy (D12): no opinion, score or automated decision. Roles seen as profiling is left to the compliance owner
  (REG-004).
- No human-owned file was changed by this run: only the G2 approval record (written by a person) differs from the
  run's start. The agent-context step was skipped as `AGENTS.md` requires.
