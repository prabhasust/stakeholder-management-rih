# F-014 hand-off: pipeline additions and work for a person (T038)

**Feature:** F-014 stakeholder register and organisation structure. **Mode of every job below:** simulated (mocks, no tenant).

## What to install

`pipeline/proposed/ci-f014-additions.yml` holds one job. Add it to `.github/workflows/ci.yml` (or install the file
beside it). A person does this; the build agent may not write under `.github/` (AGENTS.md). Nothing under `.github/`
was written.

| Job | Command | Why |
|---|---|---|
| `register-performance` | `npm run test:perf:register` | Fails the build when SC-010 is missed: 95% of page loads within 3 s, 95% of searches within 5 s (NFR-PERF-02, NFR-PERF-03). The report `test-results/register-performance.json` is kept |

Who installs it: the tech lead. To make it a required check, the product owner adds its name to the branch rule.

## Read this before you make the job required

- **The job fails today on one check.** In the run of this session (Observed) the stakeholder list door made **34**
  store reads against a budget of **6** (NFR-PERF-10). The cause is the organisation card's last contact (A-06): each
  organisation on the page does its own hierarchy read and people read. The page-load and search checks pass (p95 well
  under 3 s and 5 s) and so do the person page (7 of 8 reads), organisation page (9 of 16) and the wide organisation
  (14 of 16). A person decides before G5 whether to batch the roll-up (needs a connector change and a CR) or to change
  the budget. See "Open questions" in `implementation-notes.md`.
- No new package: the job uses Playwright, already in `package.json`.

## What a person must still run in sandbox mode

Mock results are early warning, never proof (AGENTS.md). Evidence for these comes from a real service:

1. **CR-F014-01 and CR-F014-02 contract suites in sandbox mode** (the UST tenant or the vendor test system): the
   CON-08 hierarchy queries (`listAbove`, `listUnder`), `In` filters, change sets and `writeInternalPerson`, and the
   CON-01 `businessPhones` and `department` fields.
2. **OI-F014-01 vendor facts**: confirm the hierarchy query trims hidden rows in the real store. Until then, outside
   simulated mode the tree, duplicate, roll-up and people doors answer 503 by design.
3. **OI-F014-04**: the directory-sync security role refuses RS-18's list in the real store (create and update people
   of type Internal only; no read; no other table).
4. **Ring-fence evidence** (access rules, AI behaviour and report security) comes from the real services, not the mocks.
5. **Reading level (RC-F014-RL)** at G5, by the named reviewer (see `implementation-notes.md`).
