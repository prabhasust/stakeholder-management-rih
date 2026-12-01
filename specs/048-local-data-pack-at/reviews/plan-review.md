# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02, E03 and the plan section of `prompts/author-self-check.md`. Relied on the G2 record for the gates before this one. I did not run the G3 gate check. `check_gate.py --gate G2 --no-chain` reports G2 STALE, which is expected at this gate.

**Spec changed since G2 (first item).** `spec.md` now hashes to `f53cef76efd6` (**Observed**: `shasum -a 256`). The G2-approved hash was `91ec749c8a5c`. The changes come from the checklist step (`checklists/spec-changes.md`) and from plan feedback 1: FR-003 (E = 8, top quarter at least 45%, at least 2 at most 2%, year-end rate at most 20%), FR-014 and FR-015 (stand-in lists), FR-018 (one total of rejections), FR-019 and A-02 (list age warning), and the AI governance flag. Each one is a decision recorded in `review/plan-feedback-1.md`. None adds scope the person did not decide. The person re-approves the spec at this gate.

## Earlier findings (pass 1)
- Blocking: CHK001 and the other open items had no decision row. **Fixed.** `plan.md` §Decisions has DEC-13 (CHK001, option A), DEC-14 (A-02, CHK008, CHK029), DEC-15 (CHK013, CHK014), DEC-16 (CHK015), DEC-17 (report content) and DEC-12 (CHK022). Each records its owner and date. FR-014 and FR-015 in the spec now say what DEC-13 decided, so the two approved requirements no longer conflict.
- Spec hash not cited: **fixed.** The plan header and every Sources table cite `f53cef76efd6`. A search found `91ec749c8a5c` only where it labels the G2-approved version (`plan.md` §Sources, `spec-changes.md`, `G2-pack.md`).
- `E` not fixed and thresholds looser than the SDS: **fixed.** DEC-04 and DEC-15 set E = 8 of 12, and the year-end rule is now at most 20%, as SDS §7.2 says. The two stakeholder rules stay coarse by decision, recorded as coarse at Local size.
- Minimum name pool: **fixed.** DEC-12 and TS-24 set at least 100 given names and 200 family names per background group, as a counted test.
- Per-form counts in the supplied-list report: **fixed.** DEC-17 sets one total. `threat-model.md`, `name-screen-report.md`, `local-pack.schema.json`, `data-model.md` and TS-18 agree.
- Symbolic links: **fixed.** `generator-cli.md`, `research.md` R10 and TS-20 resolve links first. TS-20 has the refusal for a link from outside into a checkout, and for an output path reached through a link.

## Blocking
None.

## Worth fixing
- `plan.md` §Decisions (DEC-18, P-PL-09): the default list age of 365 days is the only open decision, and it is not yet a decision row with a value. TS-23 already depends on 365. Fix: the approver confirms 365 or sets another figure at G3; update TS-23 if it changes.
- `plan.md` OPEN-01 (glossary) and OPEN-02 (WVR-002 text naming F-048) are tasks for a person, not the run. OPEN-02 blocks all static-content writing, because the plan says no content is written until it is done. `governance/decisions/WVR-002-build-time-ai-writer.md` here still has no mention of F-048 (**Observed**). Fix: tasks must put the static-content tasks after OPEN-02, and the person makes the change before the implement stage starts, not only "before G5".
- `plan.md` §Constitution Check P8 and P9 are "DECIDED" but "not satisfied until G3 is approved". This is honest. No change is needed, but G4 should check these two rows again once OPEN-02 is done.
- `tasks.md` does not exist yet. When it is written it needs tasks for TS-23, TS-24 and the F-004 ordering note (the impact file already says so).

## Checked and found sound
- Every FR-001 to FR-020, NFR-001 and NFR-002 maps to a design element and a test. The counts are consistent across files: 24 seeds, 48 fixtures, 52 people (40 government, 12 Evoenergy), 150 interactions, 500 links, 20 commitments.
- The engager figures (E = 8, top quarter of 2 at least 45%, at least 2 at most 2%) match across `spec.md`, `plan.md`, `data-model.md`, `research.md` and `test-strategy.md`.
- Constitution Check covers P1 to P20 with `GTE-` controls. No new dependency, service, region or Graph scope. Cost is zero with the reason given.
- The three F-003 behaviour changes each have an ADR (ADR-F048-01 and 02 accepted, 03 and 04 left for G3), and CR-F048-01 exists for the schema-change rule.
- The supplied-list design keeps the controls: in-memory only, refusals write nothing and do not fall back to the test list, the report holds one total, `clearedForClientShowcase` is a constant false. OI-01 is not marked satisfied.
- The F-004 dependency is stated in `plan.md` §Cross-feature dependencies (line 141).
- I did not review `docs/architecture/architecture.md` §F-048 in depth. The plan states no human-owned file was written by the run.
