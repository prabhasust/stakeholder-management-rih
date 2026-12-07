# Independent review: spec gate

Pass: 1

Blocking findings: 8

Verdict: not ready. The main cause is that the spec was written without reading F-016's spec. F-016 was approved at G2 on 6 Dec 2026 (by the coordinator agent under DLG-001) and is being built on `sdd/F-016`. It already holds the confirm action, the role-per-person form and a role filter. F-016 facts below were read from that branch and may still change.

## Blocking

- **B1. `spec.md` FR-011, Story 4 sc. 4 and SC-003 against FR-012, Story 4 sc. 1 and FR-018 item 6: they contradict each other.**
  - FR-011 refuses any save that holds a link with no role, on every route. FR-012 says a draft MAY list people with no role.
  - A person is on an interaction only through a link, and the spec adds no field (Key Entities). So the draft in Story 4 sc. 1 cannot be saved.
  - F-016 stores exactly this: a link with no role, on drafts only (`peopleWithoutRole`, CR-F016-07).
  - FR-018 item 6 also asks for a draft with a wrong-side role, which FR-011 forbids saving.
  - Fix: say that a draft's link may have no role and a confirmed record's link may not. Reword FR-011, sc. 4 and SC-003 to match. Say how a wrong-side draft can exist (seed only), or drop that case.

- **B2. Story 4 sc. 2 and SC-003 ("100% of confirms with every role set succeed"): they break FS-DM-02.**
  - A confirmed interaction also needs at least one internal person link, and at least one external person link unless its type is "internal only".
  - The spec never cites FS-DM-02. F-016 FR-021 does enforce it.
  - A build or test made from this spec would let through, or expect, confirms that the baseline forbids.
  - Fix: add the FS-DM-02 condition to FR-012, sc. 2 and SC-003, or state that F-016 FR-021 owns it and these succeed only when it is also met. Add a coverage row.

- **B3. Q1, Q2, FR-004, FR-005, FR-012, FR-013 and Dependencies: they duplicate or collide with work already approved elsewhere.**
  - F-016 FR-021 owns the confirm refusal. Its coverage row leaves F-015 only "other artefacts" for FS-ROL-02.
  - F-016 FR-015 owns the side rule and the retired-role rule. Its form holds the role choice.
  - F-016 FR-012 puts its own role filter on the timeline, with "one action clears them all". The timeline sits on the person and organisation pages, where FR-004 adds the lens pills.
  - F-023 (in progress) FR-017 puts its own role filter on the risk register.
  - Nothing says which filter wins, whether they combine, whether "clear all" clears the lens, or who replaces the local filters. FR-005's check could fail those features, or pass two role controls on one page.
  - Q2's options are therefore put to the approver on a wrong picture.
  - Fix: read the F-016 and F-023 specs and list them in Dependencies and Sources. Rewrite Q2 as "reuse F-016's rule and form; F-015 adds only what is missing", naming what that is. Add a requirement for how the lens and a list's own role filter behave together.

- **B4. Stories 4 and 5, FR-012 to FR-015, SC-003 and SC-004: this branch has nothing to test them through.**
  - **Observed:** the record doors are read-only. There is no interaction confirm route, link write, role change or form that holds a role choice.
  - SC-003 ("on every confirm route on the base branch") would pass with zero routes.
  - FR-017's "reached through the start command" cannot apply to a role choice that no screen holds.
  - Dependencies lets F-016 merge before or after, and `features.yml` makes F-015 depend only on F-014.
  - Fix: a person decides one of two. Either F-016 merges before F-015's plan (a hard dependency), or F-015 builds named routes and a host screen, and the spec says which.

- **B5. FR-012, FR-014, Story 5 sc. 4, FR-018 item 6 and the last edge case: they need a stored unconfirmed suggestion that is never defined.**
  - FR-014 says nothing is saved from a suggestion until the user confirms.
  - The other items need a draft that holds an unconfirmed suggested role, survives an AI mode change and blocks confirm.
  - The spec does not say where that lives (a link with no role plus an AI Suggestion row, or only on screen), how a suggestion reaches this feature from F-020 or a test, or who creates the log row that FS-AIC-03 requires.
  - Fix: state it as behaviour. For example: the suggestion is held as a pending AI Suggestion log entry, the link has no role until a person confirms, and say which feature creates the entry.

- **B6. Edge Cases (last bullet) against FR-015, Story 5 sc. 6 and SC-004: the AI off switch is contradicted.**
  - The edge case keeps showing the suggestion, marked "AI suggested", after the mode is set to Off.
  - FR-015 says no suggested role MUST be shown when Off, and SC-004 says 0.
  - This weakens FS-AIG-01 and FS-AIG-06.
  - Fix: hide the suggestion when Off and have the user pick by hand. If keeping it is wanted, a person must decide that, and FR-015 and SC-004 must say so.

- **B7. FR-012 ("name each such person") against FR-010 ("Nothing MUST show, name or count a record or link the user may not open").**
  - An owner may have lost access to a person on their own draft. The refusal would then name them, or the confirm would go through with a role missing.
  - F-016's implementation notes record the second as open: "A draft link with no role that the owner can no longer read would not stop a confirm" (Inferred there, not tested).
  - Fix: require that such a confirm is refused with a message that names nobody hidden, and add the case to FR-018 and FR-019.

- **B8. Q5, FR-004 (b), Story 3 sc. 5 and FR-018 item 8: Home has no cards to filter.**
  - Q5 says Home "has cards built from records of the six types" and names five.
  - **Observed:** Home on this branch is one sentence and a button.
  - On `sdd/F-051` the six-type cards are all empty states, waiting for later features to register them. There is no "Recent interactions" card there (it is "recent-changes"). Only the people and organisation counts hold data.
  - Built as written, choosing a pill on Home changes nothing except adding "Not filtered by role" labels. No test of the filtering can fail, and no rule makes a later Home card obey the lens (FR-005 covers lists only).
  - Fix: put the real state to the approver. Either require that every registered six-type Home card receives the role choice (and extend FR-005's check to Home cards), or move the Home pills to the first feature that fills a card.

## Worth fixing

- **Story 3 sc. 4 and Story 4 sc. 6 (Roles seen):**
  - Sc. 4 says Roles seen lists every role held on links the user may open. F-014 FR-016 excludes drafts.
  - The code (`services/bff/src/register/roles-seen.ts`) counts only links on confirmed interactions. A role change on a commitment, issue, risk or document would not show there, despite "reflect it straight away".
  - A pill could then show records for a role that Roles seen does not list.
  - Fix: quote F-014 FR-016, and either limit sc. 6 or put the code gap in scope.
- **FR-001 and SC-001 (list caps):** linked lists are cut at 100 per type, and the organisation roll-up at 300 people. Say the lens is applied before the cut and what is said when the roll-up is incomplete. Otherwise "0 such records missing" can be false.
- **Q4, FR-002 and FR-004 (a) (pill layout):**
  - Q4 says one role per side "matches the single-select pills", but two independent choices are not single-select.
  - Say whether the pills are two labelled groups and how one side is cleared without "All contexts".
- **A-01 and Q1 ("no list screen of these types"):** simulated mode has F-013 proving lists for issues and commitments (`/framework/records/{table}`). Say whether FR-004 (d), FR-005 and SC-005 include them.
- **FR-017 (SIM-CON-08):** it also requires a data class filter test (SIM-MCK-10) and a request identifier test (SIM-MCK-12). Both are missing, yet the coverage row says "Covered".
- **FR-018 item 1 and P-03 (role split):**
  - SYN-CHK-08 already sets "within 5%" for distributions, so the 5 percentage points is a looser reading, not an open gap. For Owner, 5% of 15% is far tighter than 5 points. Say which is meant and why.
  - F-016 FR-030 adds links to every confirmed interaction. Meeting the split "across all links" while changing no earlier item may then be impossible.
  - A-01's count of 33 links will be stale once F-016 merges.
- **NFR-001 and P-04:** the spec cites the owner's 7 Dec speed-test rule without a record. A search of `governance/decisions`, `docs/roadmap.md` and `features.yml` found none. Cite the waiver record (WVR-PERF-01) where it is held, or ask the person to record it.
- **Person page meaning (for the approver):** under FS-DM-05, "Customer / developer" on a person's page also lists records where someone else held that role and this person held another. The spec follows the baseline. The F-051 roles line beside the pills counts this person's own roles, so the two numbers can differ. A short on-screen sentence (FR-006 already has "someone was") and a pack case would help.

## Assumed defaults for the approver

| Item | Default | Reviewer's note |
|---|---|---|
| Q1 | Lens on record pages, Home and existing lists; later lists carry it | Sound in principle; see B3 and B8 |
| Q2 | F-015 owns role-before-confirm and the role choice | Do not accept as written; F-016 already holds both (B3, B4) |
| Q3 | No AI here; show and record suggestions; F-020 makes them | Sound; needs B5 |
| Q4 | One role per side, both must match; kept until cleared or sign-out | Acceptable; see the pill layout item |
| Q5 | Home pills filter six-type cards; others say "Not filtered by role" | Premise is wrong (B8) |
| A-02 to A-05 | F-051 patterns; changed suggestion is "User"; placeholder client roles; Local pack only | No objection |
| P-01, P-02 | Retired roles offered; header and Roles seen not filtered | No objection |
| P-03, P-04 | Split tolerance and 4 multi-role people; speed measured later | See the items above |

## Checked and found sound

- G0, G1 and the baseline hash check pass (Observed). The four SHA-256 values in the G2 pack match the files.
- The run added only `specs/015-role-lens/` and `governance/packs/015-role-lens/`; `git status` shows no change to a human-owned file.
- FS-ROL-01 to 04 are all carried with their acceptance wording, and FS-DM-01, 03, 04 and 05 match the baseline.
- Matching over only the links the user may open (FR-001, FR-010) is the stricter reading, and F-016's data model and F-023 FR-017 agree with it.
- The SYN 9.3 role percentages, the SYN 5.2 figures, the fault modes (10-second delay, HTTP 429) and the Local pack counts are restated correctly.
- A-01's seed figures hold (Observed): 33 links, all role source "user"; 6 roles, one of them a placeholder client role.
- Integration touchpoints name SYS-006 and CON-08. Actors, data classes and governance flags are filled in, and the AI flag is Yes with E09. No flag decides a legal obligation.
- Nothing adds customer CRM, an external portal or any outbound send. Auto mode is not built (decision 1).
- There are no `[NEEDS CLARIFICATION]` markers. Q1 to Q5 each carry options and a default.
- Not checked: the SHA-256 values in the spec's "Sources used" table, and every row of the scope coverage table one by one.
