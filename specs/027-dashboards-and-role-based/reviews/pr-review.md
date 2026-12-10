# Independent review: pr gate

Pass: 2

Blocking findings: 0

Review prompt: `governance/prompts/reviews/E06-code-review.prompt.md`. Verdict: **Ready for human decision.** Both pass 1
blockers are fixed. All evidence is simulated mode.

**First item for the approver (Observed):** `check_gate.py --gate G4` reports **STALE for `tasks.md`** (Phase 13 was
appended, then ticked). Re-approve it at this gate. The baseline check and G3 pass.

## Blocking
- None.

## Earlier findings

| Pass 1 finding | State |
|---|---|
| B1: a repeat was answered with no access decision | **Fixed.** `export-routes.ts` (`serveRepeat`) runs `openExport` before a kept reply, and refusals are no longer kept. `personal-view-routes.ts` (`refusalOfChange`) decides before `once`. Tests remove the right after a first success and expect a logged 403 (export, board pack, create, rename, delete). |
| B2: the default period hid later commitments and older open risks | **Fixed**, as the coordinator decided under DLG-001 (`review/pr-feedback-1.md`). For V4 on the Executive view the regenerated answer key has 11 open, 5 in progress and 4 overdue: 20 outstanding (the screen showed 4 at pass 1). |
| G5 pack out of date | **Fixed.** The `spec`, `plan`, `tasks`, `implementation-notes`, `data-model` and answer-key hashes match the files. Two smaller items below. |
| Shared circuit breaker opens for everyone | **Not fixed**, on purpose: recorded with a proposal for the architect (DEC-F027-06). |
| "SIMULATED DATA" missing in sandbox mode | **Fixed** (decided from `connectorMode`). |
| Headline totals in no export | **Fixed** (counted the same way as `DashboardAreas.tsx`). |
| Long table overruns a slide | **Fixed** (40 rows a slide, then "(continued)"). |
| Period and page size were constants | **Fixed** (`report-settings.ts`). |
| `RecordList` saved no `recordTable` | **Fixed**. |
| `npm run probe` reports the reports door `not-tested` | **Partly fixed.** It tests the door only with `--reports-door <plan>`, and no npm script writes a plan. `npm run probe` alone is unchanged, although T077 is ticked. The test suite does run the door, so FR-016 is met. |
| Tracked result file modified; `G6-pack.md` untracked | **Fixed.** Only the G5 pack and the implementation notes are uncommitted. |
| `gitleaks` and Spectral not run | **Not fixed.** A person runs both before approving. |
| Browser failures "not this feature" is Inferred | **Not fixed** (not run on the base branch). |
| Tests never seen failing (P10) | **Not fixed**; yours to accept (G5 pack section 3). |

## Worth fixing
- `specs/027-dashboards-and-role-based/evidence/screens/`, shown in `G5-pack.md` section 7: **the screenshots are from
  before the fixes** (last committed 10 Dec 13:57). `01-executive-data-light-1440.png` shows 4 outstanding commitments
  and no "Includes later commitments, and open and escalated risks of any age" in the filter statement. Do not judge the
  figures or that line from these pictures. Fix: take the pictures again and rebuild the section.
- `governance/packs/027-dashboards-and-role-based/G5-pack.md`: section 6 does not say G4 is stale for `tasks.md` (section
  5's "Gates G3, G4 pass" is from the first round). Its `.sdd-tmp/` item is out of date: `git ls-files .sdd-tmp` is now
  empty. Fix: correct both lines.
- `mocks/ring-fence-probe/`, the T077 partial above: add an npm script that writes the plan, or reword the pack and the
  task record to say the door is tested only with a plan.

## Checked and found sound
- **Open-ended period:** current risks still count Open only; escalations only while flagged; engagement activity keeps
  its window. The left-out count and the answer key apply the same rule. The reply says in words what is included.
- **Repeats:** an allowed repeat of an export gives no file and no new entry. Another user's view is still 404. An
  archived view still answers a repeated delete.
- **Probe plan:** only a loopback backend is accepted, the plan file is mode 0600, and a bad plan gives `not-tested`,
  never a pass.
- **Tests (Observed, this review):** the report system, unit and equal-count tests and the dashboards and personal-view
  web tests ran with `npm test -- --maxWorkers=3 <those paths>`: **30 of 30 files passed**.
- **Traceability (Observed):** `check_traceability.py --stage implement` passed.
- **Not done by me:** I did not run the full suite, build, lint, type check or browser specs (the figures in the G5 pack
  are the builder's), did not open an export file in Office, and did not retake screenshots.

## Defaults applied, for the approver

| Default | Where |
|---|---|
| Overdue commitments due before the 12-month period are still not counted by default | implementation notes, "Reviewer notes" |
| "This quarter" ends today, so commitments due later in the quarter are not counted | implementation notes, "Reviewer notes" |
| A request with `from` and no `to` also counts open and escalated risks of any age | implementation notes, "Reviewer notes" |
| `data-model.md` §2.2, §2.3, §4.6 and §7 are now behind the code; re-approve the departures here | implementation notes, "For re-approval" |
| Other features' write routes still replay a repeated key before deciding access (`once()`); code owners and security lead decide | implementation notes, "Follow-ups" |
| Personal views are on framework lists only, not the risk register | implementation notes, "Follow-ups" |
| A repeated export returns 200 with no file | implementation notes, Phase 9 |
| "Left out" restricted count ignores role, topic and organisation filters | `restricted-left-out.ts` |
| Engager V1 starts at zero under "Me" with the seeded data | implementation notes, Phase 8 |
| Sandbox sign-in to the reporting service is not built | `sandbox-handoff.md` |
