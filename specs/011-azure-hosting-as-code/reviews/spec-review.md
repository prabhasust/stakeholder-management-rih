# Independent review: spec gate

Pass: 3

Blocking findings: 0

Reviewed against E01 and the "Specify and clarify" items of `prompts/author-self-check.md`. I checked each pass 2 finding against `spec.md` as it now stands (sha256 `886086e6207d`, which matches G2 pack section 1 and its Sources row), then looked only for blocking problems the fixes introduced. **Observed** in this session: `check_gate.py --baseline` and `check_gate.py --gate G0 --gate G1` pass (waiver WVR-001); I relied on those records. G2 was not run. The `spec-feedback-2.md` hash (`d48a68b0dc22`) and the pass 2 review hash (`227ee398d6d2`) in Sources used match their files; the latter changes now that this file is replaced, which is expected. The checklist ticks 16 of 16 items and its scenario counts (16/6/12/8) match the spec.

## Earlier findings

| Pass 2 finding | Status |
|---|---|
| B1 Log store location | Fixed. D-08, FR-016 and Story 3 scenario 9 say one store per environment in its own subscription and one for the mock hub, none shared. FR-009 is unchanged and the mock hub stays the only shared resource. |
| B2 Just-in-time elevation carrier | Fixed. D-09 and FR-018 make the eligible assignments a tenant-side set-up done by a person. The AZ-07, NFR-SEC-A05, NFR-SEC-A13 and FS-ACC-10 rows say F-008 carries CON-14 only, and P-06 lists the item for the next replanning. |
| W1 Mock key grant | Fixed in FR-026, FR-011 and Story 3 scenario 12 (D-10). A residual gap is raised below. |
| W2 Client security-event destination, mail domain | Fixed. FR-025, Story 1 scenario 16, SC-008 and D-11. |

## Blocking
None.

## Worth fixing
- `spec.md` D-10, FR-011, FR-026, Story 3 scenario 12 against FR-003, FR-025 and FR-004. They say the mock hub's deploying identity takes the environments' components' managed identities "from the profile". No profile field holds them. FR-003 lists none, and FR-025's named-reference list is closed. The components' managed identities are also created by the hosting description, so their identifiers do not exist when the profile is written. FR-004 refuses a field the schema does not define, so the plan cannot add one without a spec change. Fix: say what the profile supplies. It could be the component names, with the grant resolved at deploy time. Or it could be a named reference per component, added to FR-003 and FR-025. Add the choice to the proposed profile (FR-020).
- `spec.md` FR-021 (line 193), Story 4 scenario 4, the Actors table (platform owner row). These still say "the UST subscription" in the singular, although each environment and the mock hub have their own subscription (FR-003, D-08). This is the wording that caused pass 2 blocking 1. Say "the mock hub's subscription", and "access to the UST subscriptions" for the platform owner.
- `spec.md` Story 1 scenarios are numbered 14, 16, 15 in that order. Renumber so they run in sequence; the cross-references to "scenarios 14 and 16" (coverage row NFR-SEC-D07, Story 1 line 80 to 82) then need updating.
- `spec.md` FR-026 says the mock hub's deploying identity has rights "to the mock hub only", then gives it a grant over the environments' components. The sentence names the one exception, so the intent is clear. State the exception in the first clause too, so a rights list built from the first clause alone is not wrong.

## Checked and found sound
- Decisions D-08 to D-11 match `review/spec-feedback-2.md` item by item, with owner, date and "applied in" columns.
- Every FR-001 to FR-027 has a scenario; SC-001 to SC-008 each trace to a requirement; SC-004's 12 placeholders (3 fields for each of 3 environments and the hub) agree with FR-020.
- The coverage table lists AZ-01 to AZ-18 and every cited baseline ID with an in or out status, a covering requirement and a carrier. Out items name a carrier feature or replanning.
- The baseline manifest's decision 6 is applied (synthetic data only, UST profile only). D-06 and D-07 are labelled as product-owner decisions, not baseline facts.
- No technology choice beyond baseline terms; assumptions A-01 to A-04 and proposals P-01 to P-06 have an owner and a due gate. The five clarifications are recorded with options and the decision taken.
- Governance flags are answered, and each "Yes" names its assessment. Nothing sends anything outside the organisation on its own, and no CRM or external portal is brought in.
- No real client name, tenant, domain or person appears. `git status` shows only the two new feature folders, so the run changed no human-owned file.
