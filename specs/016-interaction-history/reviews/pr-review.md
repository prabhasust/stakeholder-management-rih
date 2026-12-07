# Independent review: pr gate

Pass: 5

Blocking findings: 1

**Needs input.** Both pass 4 blocking points are fixed. One thing is left, and it needs pictures or your decision, not
necessarily code: the screens F-016 adds have not been seen.

Reviewed: everything since `b30bb4a`, the uncommitted edits and the four pictures included, with
`E06-code-review.prompt.md`.

Run in this review (**Observed**, simulated mode):

- Build, type check and lint passed (token-use 0 findings).
- 50 test files passed: the assistant and interaction unit, contract and integration files, `trust-facts` and
  `interaction-doors-reached`.
- `check_gate.py --baseline` passed.
- The six-week answer in `seeds/sys-009.json`: 32 meetings, 157 sources, 4,886 characters (limit 20,000). No other
  question cites more than 4.
- Not run: `gitleaks` (this session was not allowed to), the browser specs, the full suite, the secret and security
  scans, residency, Graph scopes.

## First: stale approvals

`check_gate.py --gate G4` reports G3 stale for `data-model.md`, `plan.md`, `research.md`, `threat-model.md`,
`contracts/interaction-answer-key.schema.json`, `contracts/interaction-bff.openapi.yaml`,
`contracts/interaction-screens-ui.md` and `contracts/timeline-building-block.md`, and G4 stale for `tasks.md`. All are
expected. F-019 documents also changed under CR-F016-10 (G5 pack section 1; the hashes I checked match).

## Earlier findings (pass 4)

| Finding | Now |
|---|---|
| Blocking: access-log `detail` key `check` | Fixed: `action=hidden_links`; the test validates the entry against F-006's schema |
| Blocking: six-week answer narrowed | Fixed: all 32 meetings, limit 167, compared with the seed by its own count. Your decision is recorded as DEC-F016-CR10 on the base branch |
| Merged system never started; blocked tests | Fixed: the builder reports it started and the tests ran; the faults found are fixed |
| `DEC-F016-CR09` missing | Fixed |
| Two design differences missing from the pack | **Not fixed** (part of the blocking finding) |
| F-051's last commits, test-result files, two empty files | Fixed |

## Blocking

- `specs/016-interaction-history/evidence/` and G5 pack sections 2 and 4: the screens are not shown as built under
  constitution P21, which you approved today (1.5.0, on `chore/sdd-factory-setup`; it names F-016, and pr feedback 4
  said to follow it).
  - The four pictures show only the history on person and organisation pages. There is **no picture** of the screens
    F-016 itself adds: the interaction page, the log and edit form, the source panel, the removed list and
    `/interactions`. I have not seen them either.
  - No picture is compared with `design/design-system.md` 12.1 or 12.4. Gap 9 leaves out differences visible in the
    pictures: no "Interactions" tab (the history is under "Summary"); the summary is behind "Show summary" instead of
    two lines; the timeline node is a plain dot, not a type icon; the person page offers logging twice ("Log
    interaction" in the header and "Log an interaction" or "Log one" in the history).

  Fix: take pictures of those screens, add a short table of differences (fixed, or accepted with a reason) and look at
  them. Or record that P21 does not reach F-016, because its G3 came before the principle.

## Worth fixing

### Decide or do before you approve

- **Person page "Last contact: None yet"** beside confirmed meetings (`evidence/timeline-person.png`, G5 pack gap 2).
  It was there before this branch, but the history now makes it plainly wrong. The pack, notes and release note blame
  F-014 and "F-014 research R-04". The cause is F-050's card view (`specs/050-design-system-and-modern/research.md`
  R-04; `register-views.ts:174` always sends null), which `PersonRecordPage.tsx:146-148` reads. Its comment saying the
  card has the date is false. **PROPOSAL:** raise the change request against F-050's card door and fix it soon.
- **Run `gitleaks`:** `gitleaks git . --config .gitleaks.toml --log-opts="chore/sdd-factory-setup..HEAD" --redact`.
  The edits are uncommitted, so commit first or that range will miss them.
- `access-probe-records.test.ts:49`: the limit went from 240 s to 600 s because the file takes 381 s alone. That is
  not a load failure, so DEC-TEST-LOAD-01 does not cover it. Accept it or not (gap 7).

### Before the merge

- Commit the ten edited files and `evidence/`.
- The base branch has moved on (DEC-F016-CR10, constitution 1.5.0, F-051 replanning). Take it in.
- G5 pack: section 4 says the review is pass 3, and the opening says nothing since pass 3 was reviewed; pass 4 existed.
  Cite DEC-F016-CR10, and add its condition 3 (answer time and source reads) to section 4.

### Before sandbox

- `mocks/record-store/search.ts:98-101`: the search fault was fixed in the mock only. `connectors/record-store/mapping.ts`
  (lines 283-296) accepts `null` only in secured columns. **ADVISORY:** Dataverse's Web API normally returns `null` for
  a selected column with no value, so a hand-logged interaction would probably fail there. Fix: have the connector drop
  nulls in unsecured columns, with a test (F-005 owner; gap 5).
- `services/bff/src/assistant/source-check.ts` (`checkRecord`): any failed read counts as `denied`, a throttled or
  unavailable store included, and `denied` raises the AI permission alert. One answer can now need about three times
  as many reads, so a false security alert is more likely (**Inferred**). Fix: answer "unavailable" for those two, by a
  change request to F-019.

## Assumed defaults for the approver

| Item | Default applied |
|---|---|
| Q6 (confirm or change before G5) | A Relationship Owner updates interactions of owned stakeholders as well as their own |
| Q1 to Q5 | Never overdue; follow-up places hidden; system entries look different; confirmed stays confirmed; organisation timeline includes units below |
| DEC-F016-07, -09, -12 | Engager "shared" read as own only; calendar events unavailable; `/interactions` holds only restore links, and others see "not ready yet" |
| Build | Restore accepts no `If-Match`; ids of a new interaction come from caller and `Idempotency-Key`; a type can only be retired; 20 people per query; bad filters named `filters.<name>`; pack rows from 7001; overdue commitments in the key go by due date |
| Deleted source document | The owner is told "no longer available" |
| Pictures | The builder chose the four states; the plan lists none |

## Checked and found sound

- The 167 limit is one constant, enforced in the reply reader; 168 is refused whole, also when split over messages.
  Contracts and F-019 text agree.
- Through the started system, the full answer returns and every source is logged in linked parts.
- The hidden-links entry still holds no answer and no person.
- The search mock still sends `null` for a hidden column.
- An AI-suggested draft is in F-050's answer key for its owner only, as FR-020 requires.
- The browser spec changes follow the approved screen rules (UI-05) and the pack's counts; none drops an assertion.
- Open task T069 (store calls for very large organisations) is disclosed and deferred under WVR-PERF-01.
- No human-owned file other than F-016's G5 pack was edited this round. No secret, real data or live setting seen in
  the diff (by eye; not a scan).

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/016-interaction-history/plan.md` | as on this branch | `5e1481453895` |
| `specs/016-interaction-history/review/pr-feedback-5.md` | 8 Dec 2026 | not computed |
| `.specify/memory/constitution.md` | 1.5.0 on `chore/sdd-factory-setup` | `78ee5719561f` (from its G1 record) |
| `governance/decisions/DECISIONS.md` | as at `7203d19` | not computed |
| `design/design-system.md` | sections 12.1, 12.4 | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
