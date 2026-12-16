# Sandbox hand-off: F-030 One-click Briefing Pack

Status: **Partial**. Written in the implement run of 2026-12-15 and brought up to date on 2026-12-16 (meetings T026, T027 and the web pages T030 to T033 are now built; T018 to T020 are built on the mocks, DEC-F030-03 option A). Nothing here is a pass. A person runs these checks in sandbox mode (the UST tenant or a vendor test system); the build runs on the mocks only (simulated mode), with no tenant signed in to and nothing set live (NFR-INT-02).

## What a person runs

| ID | Check (from `test-strategy.md`) | Who runs it | What it waits for |
|---|---|---|---|
| T-HAND-01 | IT-17 with the real assistant: lines and citations for the A8 meeting and a person subject, each citation re-checked | The tester, with the product owner | F-019's on-behalf-of exchange, OI-03, DEC-F030-12 **[Confirm]**, and DEC-F030-03 (T018 to T020 are blocked, so no AI line exists yet) |
| T-HAND-02 | IT-37: a trap in a real record does not change the real agent's lines. This is the **entry criterion** for the AI path. | The tester | As T-HAND-01 |
| T-HAND-03 | The real-store control for AI Suggestion rows (F-020 T-SBX-03) with the three briefing target kinds | The tester | CR-F030-04 (approved with DEC-F030-03, option A, 16 Dec 2026); runs against a real store with F-020's log writer, which the mock's RS-28a copy only warns about early |
| T-HAND-04 | The real agent gives no opinion, rating or prediction in insights (a sample of 20 packs) | The tester with the compliance owner | As T-HAND-01 |
| T-HAND-05 | The Word and PDF files opened in real Word and a real PDF reader; the marking shows on every page | Any person with both programs | Nothing. The PDF is **not tagged**; the first page says so. The Word file is the accessible format (DEC-F030-13) |

## Other checks that are a person's

- **Training use [Confirm]**: whether the assistant vendor's terms allow product data to train a model (`nfr-verification-plan.md`). The compliance owner checks the vendor's terms. Not run.
- **Spectral lint of the two contract files (T002, DEC-F030-14)**: the tech lead runs `spectral lint` by G5. It was **not run** in this build; the contract tests parse and check the files only.
- **gitleaks**: not installed in this build. A person runs it by G5. **Not run.**
- **Design pictures**: a person compares the T-PIC-01 pictures with design system section 12.2 before G5. The pictures are made with `npm run test:e2e:shots-briefing` (15 files in `test-results/briefing-pictures/`: the filter form, the Briefings page, the pack, the evidence panel and the preview, each at 1440, 1024 and 390 wide). Observed: the run passed and wrote them; nobody has compared them.
- **Real timing**: the speed check in `tests/performance/briefing-speed.test.ts` ran on the mocks only (the slowest pack took 2.2 seconds). The 90% target (NFR-PERF-06, **[Proposed]**) is the end-to-end pass of F-036.
- **Two review records** the seed needs (human-owned): `governance/approvals/004-sign-in-with-entra/directory-review-GEN-034.yaml` and `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R24.yaml`. Commit `27e09ebe` seeded review records; check they are the ones you want.

## Not built, and who carries it

| Item | Carrier |
|---|---|
| The message guard (FS-R2-21) and outbound AI drafting (FS-R2-15) | Release 2 |
| A saved pack (FR-019) | OI-12 |
| Documents as sources | Ruled out (OI-F030-03) |
| The issue page and its **Open source** links | F-022 |
| The quality set NFR-AI-07 | F-036 |
| The spend cap NFR-AI-09 | F-034 |
| The approvals NFR-AI-11 and NFR-AI-12 | A person, at G7 |
| The elevation itself (FS-ACC-10) | F-009 |
| A tagged PDF | Before G7 |

## Interim and not met

- Story 5 scenario 6(b), Engager export: **not met** (G02-B, DEC-F030-04). Fiona's export comes only from her `relationship_owner` right, which is not Engager coverage.
- FR-012 and Story 3 scenarios 2 to 6: built on the mocks as the owner decided (DEC-F030-03 option A, CR-F030-FR012); the real-service evidence is the sandbox checks above.
- The edge case "A very long pack" (DEC-F030-19): the caps are interim.
- Meetings (T026, T027) and the web pages (T030 to T033) are built and run on the mocks. The meetings list and meeting packs have a person's check only in sandbox mode (a real calendar), and `T-SPEED-01` does not yet time the meeting, review or export routes (a gap for G5).
- The web page warns before the browser tab is closed or reloaded and shows `MSG-NOT-KEPT`, but the shell has no guard for moving to another page inside the app, so that case has no warning (limitation for G5).
