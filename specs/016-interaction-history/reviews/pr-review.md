# Independent review: pr gate

Pass: 6

Blocking findings: 0

**Ready for review.** The pass 5 blocking finding is fixed: the four screen differences are gone, every F-016 screen is
pictured, and the differences kept are listed. Before you approve, run the secret scan and read the first three items
under "Worth fixing".

Reviewed: everything since `bf20aee`, the uncommitted G5 pack edit included, with `E06-code-review.prompt.md`. I opened
18 of the 48 pictures; the others I did not look at.

Run in this review (**Observed**, simulated mode):

- Build, lint (token-use 0 findings) and type check passed.
- 54 test files, 583 tests passed: timeline, interaction, shell and the two person and tab files.
- `tests/performance/bundle-size.test.ts` passed (the first-load budget has little room, and the pack does not name it).
- `check_gate.py --baseline` passed. Residency check passed (12 locations unrecorded).
- Not run: `gitleaks`, the browser specs, the full suite, Graph scopes (no new call to Microsoft 365 in this round).
  The full suite and browser results are the builder's, from the pack.

## First: stale approvals

`check_gate.py --gate G4` reports G3 stale for `data-model.md`, `plan.md`, `research.md`, `threat-model.md`,
`contracts/interaction-answer-key.schema.json`, `contracts/interaction-bff.openapi.yaml`,
`contracts/interaction-screens-ui.md` and `contracts/timeline-building-block.md`, and G4 stale for `tasks.md`. All are
expected. The pack's hashes that I checked (the two screen contracts, `plan.md`, `tasks.md`, `spec.md`) match.

## Earlier findings (pass 5)

| Finding | Now |
|---|---|
| Blocking: screens not shown or compared under P21 | Fixed |
| Person page "Last contact: None yet" | Fixed on the person page; see below |
| Run `gitleaks` | Done by the coordinator at `bf20aee`; **later commits are not scanned** |
| 600 s test limit | Accepted in pr feedback 6 |
| Commit edits and pictures; take in the base | Done; only the pack's last edit is uncommitted |
| Pack pass numbers, DEC-F016-CR10 and condition 3 | Fixed |
| Connector nulls; `source-check.ts` | Not changed, as decided; listed as open before sandbox |

## Blocking

None.

## Worth fixing

### Before you approve

- **Secret scan.** Commit the pack, then run
  `gitleaks git . --config .gitleaks.toml --log-opts="bf20aee..HEAD" --redact`.
- G5 pack section 1, `review/impact.md`: **FR-025 is missing from the spec amendments.** `spec.md` FR-025 says "The
  timeline MUST offer 'Log an interaction'"; the timeline now leaves it out and the record header offers "Log
  interaction". Fix: amend FR-025 with the others.
- G5 pack gap 2, `docs/release-notes/F-016.md` line 67, `implementation-notes.md` "PR feedback 6": **the F-050
  follow-up names the wrong screen** (my pass 5 wording led to this). The list's cards do show a last contact
  (`stakeholder-cards.ts:113`). The empty one is the list's **detail panel**: `StakeholderPanel.tsx:49,60` reads the card
  view (`register-views.ts:174`, always null) and says "Last contact: None yet" beside confirmed meetings. Its comment
  on line 48 is false. Fix: correct the three texts so the change request is raised against the panel and card view.

### Decide, now or as a follow-up

- `useLastContact.ts:295-297`: the person page ignores confirmed interactions dated in the future. The register's rule
  (`linked-records.ts:79`, F-014 FR-001 "latest confirmed interaction") does not. Once a user confirms a future-dated
  meeting, the person page and the stakeholder list will show different dates. The pack lists no assumption for this
  (**Inferred**; I found no future date offset in the seed). Fix: choose one rule and record it.

### Gaps in the evidence

- "Open source" on a timeline entry is new in this round and is in no picture. `timeline-design.test.tsx:111` registers
  its own footer button, so no test I searched would fail if `openSourceOf` in `interaction-registrations.tsx` were
  removed. Fix: one test on the real registration, and one picture with the panel open in an entry.
- In that place the panel misses the indent fix: the rule is scoped to `.interaction-card` (`interactions.css`).
  **ADVISORY:** every such button is also named just "Open source"; add the subject, as "Details" does.
- `evidence/source-panel-1440.png`: the interaction "Email exchange on a regulatory timeline question" (29 Nov 2026)
  opens a source email called "Joint working group preparation" (13 May 2025). The seed link is older than this round,
  but anyone looking at the screen will take it for the wrong email. Fix: a source that matches its interaction.
- G5 pack section 7 does not name the two date tests that failed across midnight UTC. Name them.

### Before the merge

- `test-results/register-duplicate-timing.json` is changed and `test-results/interaction-store-calls.json` is new, both
  from test runs. Do not commit them.
- This round's commits are "wip snapshot" commits, not one per task (disclosed in the pack). Accept or squash.

## Assumed defaults for the approver

| Item | Default applied |
|---|---|
| "Last contact" with older pages not loaded | Left blank, not "None yet" |
| History while another tab is chosen | Read once, when the page opens |
| Empty history's one action (FS 9.5) | The header's "Log interaction" |
| On the "Interactions" tab | Counts, Key facts and Owners are hidden |
| Screen differences from 12.1 and 12.4 | The table in G5 pack section 2 |
| Home's log tile and button | Only for a user who may create; they open the form (changes F-051's Home) |

Accepted in pr feedback 6 and not repeated here: Q1 to Q6, DEC-F016-07, -09, -12 and the build defaults.

## Checked and found sound

- In the pictures: the "Interactions" tab with its pill and underline, two-line summaries, type icons on the line, one
  "Log interaction", the tinted entry and its panel, the participants table, form sections and errors, the phone action
  bar above the shell's bar, empty and busy states.
- The selected panel shows only what the timeline door already returned. It makes no new read.
- "Last contact" comes from the unfiltered history as the user sees it; drafts are left out; a failed read claims
  nothing.
- Home asks the same create right as quick create; no answer means no tile. The create door still decides.
- The changed tests follow the new screens. The removed assertions are about "Show summary" and "Log one", which no
  longer exist.
- No human-owned file other than F-016's G5 pack changed in this round.
- No secret, real data or live setting seen in the code diff I read (by eye; not a scan).

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | as on this branch | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | as on this branch | `5e1481453895` |
| `specs/016-interaction-history/review/pr-feedback-6.md` | 8 Dec 2026 | not computed |
| `design/design-system.md` | sections 12.1, 12.3, 12.4 | not computed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not computed |
