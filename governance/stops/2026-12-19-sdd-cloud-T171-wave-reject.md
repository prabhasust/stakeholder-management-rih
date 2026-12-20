**Ready for review** (decided 20 Dec 2026; T171 built on the decision, see the end)

# Stop note: T171, `sdd-cloud wave reject`, needs a decision on how a merged feature is revised

- **Who decides:** the owner (a driver change needs the owner's own OK; the approved plan says none is needed).
- **Stopped:** T171 only. T172 and T173 go on: neither needs a wave rejection.
- **Last safe state:** branch `chore/sdd-cloud` at `a42ca7e72c` (T170). Every committed task's tests pass; nothing of T171 is written.

## What I was doing

Building T171: `sdd-cloud wave reject W<n> F-NNN -m "…"`. Per spec FR-93 and plan section 20.2 (P19), the
named features "get a revise round, and the wave stays open".

## What blocked me

By the time the owner gives (or refuses) the end approval, every feature of the wave is already merged into
`sdd/W<n>` and closed by the driver. That is how the wave merge works (T160, FR-88): after the pr approval the
cloud runs the driver's `sdd merge`, which closes the feature, removes its worktree, and its workflow run ends
as `completed`.

The driver's revise round (`sdd reject` then `sdd advance`, in `tools/sdd.py`, `advance_one` and `revise`)
only works for a feature paused at a gate: it runs `workflows/sdd-revise.yml` and then
`specify workflow resume <run>`. A closed feature with a completed run cannot be resumed, and `sdd status`
shows it as `closed`, so no command sends it back. Plan section 20.3 says no driver change is expected for
phase 7, so this gap was not planned for.

## Options

1. **A driver change, DR4: `sdd reopen F-NNN -m "…"`** (a patch for you, as DR1 and DR2 were). It would
   recreate the feature's worktree on its branch (the branch is kept after the merge), clear `closed` and
   `merged`, start a fresh run of the feature's workflow from its pr gate with your words as the rejection,
   and reopen the wave, so `settle_waves` closes it again once the feature is closed and R-W<n> stays closed.
   `wave reject` then runs it on the wave's base in the bucket and queues the revise run.
   - Consequence: the only option that gives a real revise round with every gate check (review, gate suite,
     design check). It needs a new way to start a workflow run at its last gate, which the Spec Kit engine
     may not support (Inferred, not tested): a spike first, then the patch. Largest effort.
2. **A new feature for the fix.** `wave reject` adds a feature to `features.yml` in the same wave, "Revise
   F-NNN: <your words>", depending on F-NNN, and the wave stays open until it is merged.
   - Consequence: no driver change, and the fix goes through every gate like any feature. But it changes
     `features.yml` (a planning file) from your words, and the fix has a spec, plan and tasks of its own,
     which is slower than a revise round.
3. **Reject the whole end approval only.** `wave reject W<n> -m "…"` records your words, keeps the wave open
   and does nothing else; you start the fix yourself on the laptop (for example with option 2's feature).
   - Consequence: smallest change and no new mechanism; the "revise round" of FR-93 is not automatic.

**PROPOSAL:** option 2. It keeps every gate, needs no driver change, and works with the engine as it is.

## Next human action

Choose an option (or another). With option 1, also OK the driver change. I then build T171 tests first.

## Decision (G10 restart)

- **20 Dec 2026, the owner, in the sdd-cloud session:** "Option 2: new feature".
- T171 restarts on that decision: `wave reject` adds a revise feature to the wave, and the wave stays open until it is merged. No driver change.
