# Proposal: no pr gate below 80% of tasks ticked (item 6)

**Needs input.** This is item 6 of the coordinator's overnight retrospective (11 Dec 2026). It changes `workflows/sdd-feature-governed.yml` and `tools/sdd.py`, so it needs the owner's own OK before I build the patch.

## The problem

- F-033 reached the pr gate with 16 of 107 tasks ticked (coordinator, 11 Dec).
- In the workflow, after the convergence gate, round 2 builds open tasks for at most 5 rounds. It stops early when a round ticks no task. Then `review-pr` and `gate-pr` run, whatever is left (Observed in the workflow, lines 154 to 290).
- The engine cannot go back from a top-level gate. A loop cannot hold a gate either: the workflow's own comment at lines 150 to 152 explains why.

## The change (PROPOSAL)

1. **`sdd.py open-tasks F-NNN --at-least 80`:** exit 0 when at least 80% of the tasks are ticked, and 1 otherwise. Without the option, it behaves as today: every task ticked.
2. **The workflow:** a new top-level step `round3`, before `review-pr`. It is an `if` that runs only below 80%. Its body has two parts:
   - `build-rounds-3`: the same do-while as round 2, with implement, verify, repair and `another-round`, at most 5 rounds.
   - `pr-ready`: `open-tasks --at-least 80`, without `continue_on_error`.
3. **If the rounds reach 80%,** the run goes on to `review-pr` and `gate-pr` as today.
4. **If they do not,** the run fails at `pr-ready`.
   - Status `failed pr-ready`: no pr gate is raised, and the gate watch sees `failed`.
   - `sdd retry F-NNN` resumes a nested step by re-running its parent's whole body (the workflow's comment at line 151), which is another set of build rounds.
   - A build that is stuck, where a round ticks nothing, still stops after one round, so a retry costs one round, not five.
5. **The laptop and the cloud** run the same workflow, so both change. The cloud job image needs no rebuild: it uses the base branch's workflow and driver.

## How I would check it

- A test for `open-tasks --at-least` (exit codes at 79%, 80% and 100%, and with no tasks).
- A real-engine probe with Spec Kit 0.12.11, as for item 2:
  - a stand-in agent ticks 10% of the tasks a round; confirm the run fails at `pr-ready`;
  - `sdd retry` then runs build rounds again;
  - a run at 85% goes straight to `gate-pr`.
- I deliver it as a patch for the owner to apply, as with items 5(b) and the allow rules.

## Questions for the owner

1. OK to build this patch (`workflows/sdd-feature-governed.yml`, `tools/sdd.py`)?
2. Is 80% counted over every task in `tasks.md`, including the ones converge added? (PROPOSAL: yes, as `task_counts` counts them now.)
