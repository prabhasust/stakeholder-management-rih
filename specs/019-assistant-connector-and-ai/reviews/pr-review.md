# Independent review: pr gate

Pass: 7

Blocking findings: 0

I read the code and notes; I did not run tests, because the shell asks for approval in this session. Results below are **Observed** where I read a file or git state, and **Inferred** where I rely on the notes' recorded runs.

**Earlier findings (pass 6)**

| # | Finding | Status |
|---|---|---|
| B1 | `access-offline` and `records-offline` wrappers fail, cause unexplained | **Fixed.** Causes are now known (output over the 1 MiB capture buffer; 620 s against a 600 s limit). Fix matches `review/pr-feedback-5.md`, see below |
| W1 | §13 "Open" paragraph contradicts feedback | Fixed. §13 and §14 now give the two causes |
| W2 | G5 pack stale | Fixed in the working tree: the pack's checks table and files list are refreshed (uncommitted) |
| W3 | §13 uncommitted | Mostly fixed: §13 and §14 are in the snapshot commits; one table row added to §14 is still uncommitted |
| W4 | "308 reached" provenance | Handled: §13 says it is **Inferred** from `assistant-ring-fence-probe.test.ts` and not confirmed per file. Acceptable |

**What the fix changed (Observed, `git diff 58dc364 HEAD`)**
- `tests/integration/access-offline.test.ts`: adds `maxBuffer: 256 * 1024 * 1024` with a why-comment. No assertion changed, no limit raised (420 s is as before).
- New `vitest.assistant-offline.config.ts` and `tests/integration/assistant-offline.test.ts`: same blocker (`tests/support/offline-setup.ts`), a refusal case (fixture call to 192.0.2.1 must fail and name the host) and a grant case (suites pass and none was blocked). The refusal case is a real check: it would fail if the blocker were absent.
- `vitest.offline.config.ts`: the two F-019 globs are removed. I checked that nothing else drops them: they are included by the new config, so every F-019 suite still runs offline. The 600 s limit of `records-offline` is unchanged.
- The two child log files are not in the tree or in git.
- `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/`, `prompts/`, `policy/` and `governance/harness` are not in the diff since the base commit of this round.

## Blocking
None.

## Worth fixing
- **W1. `records-offline` has little headroom.** The notes record 537 s and 550 s against the 600 s limit (`implementation-notes.md` §14). It passed, but it was 620 s before the move, so one slow machine could fail it again. Do not raise the limit; consider moving another group of suites into its own wrapper, or ask a person to decide.
- **W2. Stale-approval list is shorter than pass 5's.** The G5 pack and §14 list only `data-model.md` for G3 and `tasks.md` for G4. Earlier passes also listed `plan.md`, `quickstart.md`, `research.md` and `contracts/assistant-copilot-studio.openapi.yaml` (port 3447, `review/impact.md`). Please re-run `check_gate.py` at G5 and list what it reports, so the approver re-approves all of them.
- **W3. Uncommitted edits.** `G5-pack.md`, `implementation-notes.md` (one §14 row) and `test-results/register-duplicate-timing.json` are modified. Commit the first two; the timing file is generated output.
- **W4. Scan not run.** `gitleaks` is not installed, so the security scan has no result. The approver should know the scan evidence is missing, or run it.
- **W5. The refusal-first claim is not checkable.** §14 says the refusal case failed before the config existed. I cannot verify that from git, since the snapshot commits are combined. Accepted on the notes' word (**Inferred**).
- Carried unchanged, for a person to confirm: `data-model.md` §5.2 readability; uuid v5 decision record; T-OBO-01 / UAT-19 / UAT-20; CR-F019-05; F-014 pack-items test loosened for the FILTER-013 marker.

## Assumed defaults for the approver

| Default | Status |
|---|---|
| Assistant mock at `127.0.0.1:3447` | Needed by the clash with F-017's mocks; confirm at G5 |
| Pack 2.8.0 after F-014 2.6.0 and F-017 2.7.0 | Matches `pack.json` and the version tests |
| Six-week question names only active, not-unverified, ACT Government attendees | Generator change forced by F-014's register cases |
| `doors.assistant` stays `null`; `withoutAssistantToken` test-only; document ids are uuid v5 | Unchanged |
| F-019's offline run lives in its own wrapper, `assistant-offline` | New this round, from pr feedback 5 |

## Checked and found sound
- **Wrapper fix is a fix, not a loosening.** A bigger capture buffer and a separate wrapper; no skipped suite, no dropped file, no weaker assertion, no raised time limit.
- **Offline coverage is kept.** F-019 suites still run with outbound network blocked, and the blocker has a failing fixture to prove it works.
- **The ring-fence fix** (pass 5, unchanged): `access-probe-register.test.ts` adds only the assistant-door plan and assertions; the probe is unchanged and a run without a plan stays `incomplete` (fail closed).
- **Safety rules:** no live connector, new Graph scope, non-Australian region, secret or real data in this round's changes.
- **Recorded results (Inferred, from the notes):** full `npm test` 717 files passed, 6,195 tests passed; the three wrappers pass; build, lint, type-check, residency and graph scopes pass. Please treat these as the author's evidence, not mine.
- **Review records** for GEN-014 and GEN-009-R4 are present and committed by a person.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/independent-review.md` | working tree 2026-12-06 | not hashed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not hashed |
| `prompts/author-self-check.md` (implement list) | working tree | not hashed |
| `specs/019-assistant-connector-and-ai/review/pr-feedback-5.md` | 2026-12-06 | not hashed |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` §13, §14 | working tree | not hashed |
