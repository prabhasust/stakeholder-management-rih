# Needs input: F-051 waits for the product owner to accept the first screen

**What I was doing.** Continuing the build of F-051 from the first unticked task.

**What blocks it.** `tasks.md`, Amendment A (approved at G4): "Do not start phase 1b until `review/owner-acceptance.md`
records the owner's acceptance." That file does not exist in `specs/051-design-system-families-for/review/`. The run
instruction to keep going does not mention the acceptance, so I did not treat it as one.

**Done before stopping.** T016 (the list of every screen and state), which belongs to phase 1a and was still open.

**Not started.** T010 to T015 (sign-in, the count read, Home) and T020 to T038 (every other screen and the proof).

**To look at.** Run `npm run start:local`, open the stakeholder list, click a row, then open the person's page.
Pictures: `specs/051-design-system-families-for/evidence/phase1/`. Two points marked for the owner in
`implementation-notes.md`: the search box says it searches records, and it finds pages only; the list has no column
sorting.

**Options.**

| Option | What happens |
|---|---|
| A. Accept the first screen (recommended if it looks right) | Write `review/owner-acceptance.md`, then restart the run. All remaining tasks are built on this design |
| B. Ask for changes | List them; the first screen is changed before the design reaches any other screen |
| C. Waive the review | Record the waiver in the same file; sign-in, Home and every other screen are built on a design not yet seen |

**Who decides.** The product owner (Amendment A names the owner's own browser review).

**State of the branch.** `npm run build` and the browser suite pass. `npm test` has the known failures listed in
`implementation-notes.md`. Lint and type check were **not run** in this session, so I cannot say the branch is clean
for them. Last snapshot commit when this was written: `d0db7f0`; later edits are in the working tree.
