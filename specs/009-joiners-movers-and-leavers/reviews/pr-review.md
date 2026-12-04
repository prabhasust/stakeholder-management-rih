# Independent review: pr gate

Blocking findings: 3

Pass: 1. Reviewer: independent run (not the builder). Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md`
v2.4.0, plus the "Implement" items of `prompts/author-self-check.md`. Branch `sdd/F-009` at `134bf22` plus the working
tree (uncommitted: `G6-pack.md`, `tasks.md` T061, `uat.md`), compared with the base branch `chore/sdd-factory-setup`.

**Gate state (listed first, as the review prompt asks).** `check_gate.py --gate G4 --feature 009-joiners-movers-and-leavers`
(**Observed**) reports these as STALE, and nothing else:
- G3: `data-model.md`, `contracts/directory-access-port.md` (T002), `contracts/bff-job-control-relay.openapi.yaml` (T003).
  The approved tasks told the implementer to update these. Expected.
- G3: `contracts/identity-mock-directory-changes.openapi.yaml`. T048 does not name this file. The change (the `planned`
  action) comes from CR-F009-05, which the product owner accepted in `review/convergence-feedback-1.md`. **The approver
  confirms that CR-F009-05 covers this file.**
- G4: `tasks.md`. All 60 boxes are ticked, and convergence pass 2 appended Phase 10 / T061, which is **unticked**. A
  word-level diff against the approved version (`6c5ee5a`, sha `481c4768…`, **Observed**) shows only the 60 ticks plus
  that appended block. No task text was changed.
- `check_gate.py --baseline`: PASSED (**Observed**). G0 to G2 rely on their valid approval records.

**Checks.** I could not run build, test, lint or type-check: this session cannot run `npm`, `npx` or `python -c`
without approval, and it is non-interactive. Their status is **not run** by this reviewer. The implementer reports them
all passing at 16:19 (`implementation-notes.md`, "Closing checks"), and the convergence run reports 552 of 552 test
files passing. Treat those results as the author's evidence, not mine. My findings come from reading the code, the
tests and the generated output.

## Blocking

- **`services/bff/src/directory-access/support-access.ts`, `applySupportAccess`, elevated branch (lines 57–63)**:
  When a support administrator is elevated, the function returns `{ ...user, scopes, clearance, …, elevatedForSupport }`.
  That keeps **every role the person's hub groups gave them**, not only `support_admin`.
  - Failure case: a person who is in both the support group and, say, an engager or executive group gets that role's
    `edit` and `export` grants on business records in the elevation's scopes, at up to the elevation's highest level,
    for as long as the elevation lasts.
  - What it breaks: CR-F009-04 ("view only; never export, change or delete") and FR-026 ("Membership of … any hub group
    MUST NOT on its own give a support administrator any business record").
  - The documents gateway blocks store and move through `viewOnly()`, but the records path (`access-request.ts`
    `userAccess` → F-006 `decideAction`) has no such guard.
  - The refused branch already handles the dual-role case (it sets `roles: []`), so the two branches disagree.
  - `tests/integration/f009-elevation.test.ts` ELV-02 checks export only for an account whose only role is
    `support_admin`, so no test covers this case.
  - **Fix:** in the elevated branch set `roles: ["support_admin"]`, so only the `while-elevated` view grant can apply.
    Add an ELV case for a support administrator who also holds a hub role with `edit` or `export`, and assert that
    edit and export are refused during the elevation.

- **`tests/fixtures/environment-profiles/simulated.json` with `scripts/start-local.ts` (default profile) — the
  developer local start refuses everyone**:
  - The fixture's `identity.hubGroupIds` includes `…0000000000c1` and `…0000000000c2`.
  - The generated identity seed `data/synthetic/seeds/sys-001.json` holds neither: I counted 0 occurrences
    (**Observed**).
  - The profile loader requires `directoryPickup.groupIds` to contain every hub group (`pickup-settings.ts:54`).
  - The pick-up is all or nothing (`directory-pickup.ts` step 4). So on `npm run start:local` with no placed profile
    (the default, because `environments/ust-profile.json` does not exist), the first read fails on a missing group, the
    record is never read, and **every `/api` request gets 503 `identity_unavailable`**.
  - The implementer saw this (`implementation-notes.md` "Waiting for a person", first bullet: F-010 e2e 6 failed). They
    patched only the e2e harness (`tests/e2e/global-setup.ts`) and left the shipped default broken.
  - `quickstart.md` rows 7 and 10 tell a person to run exactly this command. Row 7 would still report "every actual =
    expected", because the scenario expectations do not look at the hub (see "Worth fixing" 1), which hides the fault.
  - **Fix:** make the default local start usable with the generated seed. Either:
    - (a) `start-local` uses a profile whose hub and pick-up groups are the generated seed's, with the F-004 and F-006
      tests that need the small seed's c1/c2 groups passing their own profile; or
    - (b) a person decides that the fixture is not a supported start, and `quickstart.md` and the runbook say a placed
      profile is required first.

  Either way, add a test that starts the default local suite on the generated seed and gets a 200 from `/api/me` for a
  seeded hub user.

- **`specs/009-joiners-movers-and-leavers/tasks.md` Phase 10, T061, and
  `tests/contract/bff-job-control-relay.test.ts:66` (`BACKEND_400_NOT_DECLARED`) — open contract gap**:
  - Six relay operations answer the backend's own 400, which `contracts/bff-job-control-relay.openapi.yaml` does not
    declare for them.
  - The contract test exempts them by name, so TS-F009-JOB-04 ("every relay reply validates against the contract") is
    not met as written.
  - T061 is unticked and waits on a change request (F14) that only a person can accept.
  - Approving G5 as it stands leaves the build out of line with its own approved contract, with the decision undecided.
  - **Fix:** a person accepts or refuses the CR (the PROPOSAL in `implementation-notes.md`, "CONTRACT GAP"). If it is
    accepted, T061 adds `400: BadRequest` to the six operations and removes the exemption list. If it is refused, the
    relay must stop answering an undeclared 400 on those routes.

## Worth fixing

1. **`tests/scenarios/f009/*.yaml` (generated by `data/synthetic/directory/generate-change-scenarios.ts`) — the run
   reports prove that steps were delivered, not what the hub did.**
   - Every expectation in the five files is `target_received`: 15 in `every-change-kind.yaml`, 2 in
     `elevation-approved.yaml`.
   - So "100% actual = expected" (SC-009) would still hold if the pick-up tick did nothing, or if the hub refused
     everyone (see Blocking 2).
   - `f009-every-change-kind.test.ts` adds a check of the identity run's after-state. That proves the directory
     changed, not the hub's access.
   - The hub outcomes are proven elsewhere (`f009-leaver`, `-joiner`, `-mover`, `-roles`, `f009-elevation`), so SC-009
     is met as literally worded. The review prompt still asks for expectations that fail when the behaviour is missing.
   - F-043's schema already offers expectations that would do this:
     - `siem_event {type: permission.change, user}` after each pick-up tick;
     - `siem_event {type: privilege.elevated, user}` for the elevation files;
     - `event_outcome … played`.
   - **Fix:** have the generator emit at least one hub-side `siem_event` per played change and per elevation, so the
     report fails when the hub does not react.

2. **`services/bff/src/start-backend.ts` returns `supportAccess`, but nothing wires it in.**
   - `startLocalSuite` builds `access` before `startBackend` and never passes `startedBackend.supportAccess` into it
     (`scripts/start-local.ts:521–533`).
   - In the started backend, the records path and the settings routes therefore run without the support step.
   - Today this fails closed: no business record route exists yet, and without the mark `grantHeld` gives
     `support_admin` no business view.
   - But the T055 note "the backend always gives one (startBackend)" is not true of the running process. FR-026 is
     proven only in test worlds.
   - **Fix:** wire it at the start, or record in `handoff.md` §2 that F-024 must pass `startedBackend.supportAccess`
     into the records services and the documents gateway.
   - **Related:** when wired, the refused branch (`roles: []`) also removes `support_admin`'s F-006 `technical` and
     `configuration` rights whenever no elevation is active. FR-026 restricts business records only. A person should
     confirm this side effect is intended before F-024 wires it.

3. **`support-access.ts:57–61`, overlapping elevations are flattened.**
   - The highest level of any elevation is applied to every scope of every elevation.
   - Example: elevation A opens Network at restricted and elevation B opens Retail-facing at general. Together they
     clear Retail-facing to restricted.
   - FR-026 says "the union when elevations overlap", and F-008's `hasActiveElevation` returns flat lists, so this may
     be F-008's interface limit.
   - **Fix:** a person confirms that the union means scope × level pairs are not kept. If they must be kept, raise it
     against F-008's check.

4. **`services/bff/src/job-control/relay.ts:276`, `tokenFor` failure.**
   - A thrown `tokenFor` (for example a failed on-behalf-of exchange when hosted) is outside the `try`. It rises to
     `server.ts:310`, which answers a bare 500 with no body and no log line.
   - The contract's answer for "background service unavailable" is the 503 `dependency-unavailable` problem, and F-004
     expects one log line per `/api` request (RD-23).
   - **Fix:** move the `tokenFor` call inside the `try` (or give it its own), answer `dependencyUnavailable`, and log a
     `job-control.relayed` line with status 503.

5. **P10 gaps without a mutation check.**
   - The implementer states plainly that `tests/integration/f009-fail-closed.test.ts`,
     `tests/contract/f009-bff-access-change.test.ts` and `tests/security/f009-record-not-exposed.test.ts` were written
     after T031 and never seen failing.
   - Unlike T025–T028, T042 and T052, they were not re-run against a swapped-out seam.
   - **Fix:** run them once with the backend's membership set to `agreeingMembership()` and record the failures in the
     P10 table.

6. **`services/bff/src/documents/documents-gateway.ts` `listFolders`.**
   - `access.scopes.includes(scope as "network")` casts to one literal scope to satisfy the type (RD-08, RD-21 spirit).
   - The success result is also built inline on one 180-character line.
   - **Fix:** cast to `TeamScope`, or narrow through the vocabulary, and split the line.

7. **Commits.** The branch holds `wip(F-009)` snapshots, not one `T### [FR-###]` commit per task (AGENTS.md, RD-27).
   The G4 approval says "No commits (the coordinator snapshots)", so this is the approver's decision and not a defect.
   The approver should know that the merge will not show per-task history.

## Assumed defaults (for the approver)

| Item | Default applied | Status |
|---|---|---|
| Q6 alert after | 30 minutes, a setting below 60 | Confirmed at G4 ("Q6 and Q7 defaults as decided at G2") |
| Q7 / A-05 support group not read by CON-01 | CON-01 refuses it; it passes only between the two mocks | Confirmed at G4 |
| Implementation ASSUMPTIONs (`implementation-notes.md` "Decisions taken by default") | About 50, each with the option not taken | None contradicts an approved source as I read it, apart from those raised above (T055 "backend always gives one"; T048/T046 expectations) |

## Checked and found sound

- **Generated output, counted** (**Observed**, `data/synthetic/seeds/sys-001-changes.json`):
  - 14 change records: 1 `history_leave` (−45 d), 1 `history_join` (−30 d), 1 `joiner`, 2 `mover` (Network→Retail-facing
    and the reverse), 1 `leaver_removed`, 2 `leaver_disabled`, 1 `acting_role_start`, 1 `acting_role_end`, 1
    `scope_removal`, 1 `clearance_gain`, 1 `clearance_loss`, 1 `joiner_reenabled`.
  - This covers FR-019 items 1 to 9, at least one each (Q4 decided A).
  - Only synthetic `0e5a1000…` object ids. No names or addresses.
  - `generation.reviewRecordId: GEN-009-R1` matches the review record on the branch.
  - The 4 elevation files cover FR-019 item 10: approved, overlap, removal-fails, never-approved.
  - `every-change-kind.yaml` plays all 12 run-time records and traces the 2 history records.
- **`confirm-membership.ts`**:
  - Rules 1 to 5 in the order of data-model §3.
  - The age is measured from the run's start, refused at ≥ 60 minutes. A never-read record refuses.
  - Disabled → 401 before groups are looked at.
  - Confirmed groups are the intersection of the token's and the directory's groups.
  - The gain rule needs both `iat` and the groups claim, so nothing is widened.
- **`auth-decision.ts`**:
  - Step 5a sits after the scope and guest checks and before the hub-group check.
  - The token's groups are replaced for every later step.
  - `membership` is required, so no caller can leave out the directory.
  - `server.ts` maps 503 / `token_predates_change` / 401 / 403 correctly and logs membership refusals once.
- **`directory-pickup.ts`**:
  - All or nothing.
  - The previous record is kept on any failure.
  - Disabled leavers are kept with no group (401, not 403). A 404 drops the user.
  - Changes are queued after the record is replaced, so a full outbox never keeps old access.
  - Log lines hold counts and categories only (P-01).
- **`pickup-settings.ts` and the profile schema**:
  - `everyMinutes` ≤ 30 and `membershipMaxAgeMinutes` ≤ 60 (FR-007).
  - Alert before refusal.
  - The support group is refused (Q7).
  - A loopback `jobControl` address is refused outside simulated mode.
  - The backend does not start without `directoryPickup`.
- **`relay.ts`**:
  - The path is rebuilt from validated values only. The patterns exclude `/`, `%`, `.` and spaces after decoding.
  - Actions are decided by F-006's job-action decision on the confirmed groups. Reads need `hub_administrator` or
    `support_admin`.
  - A refusal sends nothing and never calls `tokenFor`.
  - It never forwards the backend's own bearer.
  - Its log lines hold no body, id or token (P-06).
- **Web**:
  - `bff-client.ts` retries once, only on the `token_predates_change` header. The body is never read for it.
  - `msal-client.ts` `forceRefresh` is passed through.
  - The 503 text is the CR-F009-01 wording.
- **Identity mock**:
  - The change route accepts only this run's `MOCK-TOKEN-` credential, a strict body (1024 bytes, no extra
    properties) and a reset.
  - The engine intake plays only planned records, checks every step before applying the first, and logs the change id,
    never the person (T-17, P-01).
- **CR-F009-04 in F-006**:
  - `grantHeld` gates the `while-elevated` grant in `decideAction`, `areasFor` and `mayEverDo`. Only the support step
    sets the mark; `accessOf` never does.
  - (The dual-role gap is Blocking 1.)
- **Graph and residency**:
  - CON-01 still uses only `Directory.Read.All` (application, already in `graph-permission-register.yaml`). No new scope.
  - No region, live connector, secret or real data in the code I read.
  - The web app gains no directory call (`tests/security/web-no-directory-call.test.ts`).
- **Protected files**:
  - The run changed no `AGENTS.md`, `CLAUDE.md`, `.github/**`, `prompts/**` or `governance/{baseline,harness,standards,semantics,regulatory}/**`
    file.
  - The `governance/approvals/**` files on the branch (G2–G4, GEN-010, GEN-009-R1) name the person who approved them.
    I relied on them and did not raise them.
- **"How to read this change"**: present in `implementation-notes.md` and the G5 pack. It matches the diff's
  structure (foundation, then one paragraph per story).

INJECTION-SUSPECT: none found.
