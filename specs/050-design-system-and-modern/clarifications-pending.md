# Clarifications pending — F-050 Design system and modern UI theme

Raised at specify, 2026-12-06, with no person available. Each default is the most restrictive, cheapest
to reverse and closest to the approved baseline (`prompts/clarify-headless.md` step 3). Each is applied in
`spec.md` and marked `(assumed - pending review)`. **None is a person's decision.** The product owner
confirms or changes each one at G2.

The four starting decisions in the brief (D-01 button case, D-02 typeface, D-03 initials only, D-04 token
contract via ADR) are the product owner's and coordinator's, not questions raised here; they are listed in
`spec.md` Clarifications for confirmation at G2.

## Q1 — Where do the plain words for "who can see this" in the trust strip come from?

**Why it matters**: The brief asks the trust strip to say who can see an item "in plain words, never the
scope" (FS §9.6: "'scope' is never shown to users"). No approved source says what the words are. Getting
it wrong could reveal a ring-fence name to the wrong person or mislead a user about who can read a record.

| Option | Answer | Implications |
|---|---|---|
| A | A client setting gives one plain-words phrase per ring fence and sensitivity level; the strip shows the record's phrase; a fixed fallback ("Only people with access to these records can see this.") where none is set | Client-neutral, a setting not code (BI-02). Names no person. Needs the record's ring fence in the web app; if not already returned, an ADR and G3 change request (A-05) |
| B | Fixed words from the sensitivity level only ("Sensitive: only people cleared for Sensitive can see this") | No setting, no API change; says nothing about the ring fence, so less useful |
| C | List the people or groups who can see the record | Reveals membership; needs a new access read; against the "no new behaviour" scope |

**Recommended default: A**, falling back to B's wording style where no phrase is set. **Applied** in FR-017(b),
Story 2 sc. 2, Key Entities, A-05.
**If you choose B**: FR-017(b) uses level-only words; the setting and A-05 are dropped. **If C**: out of this
feature's scope; it needs a new access feature.

## Q2 — Who may open the living style guide page, and when?

**Why it matters**: The style guide shows synthetic people and records. In a live client environment, synthetic
records beside real ones could confuse users, and FE-30 / SIM-PRN-08 tie synthetic content to the marker.

| Option | Answer | Implications |
|---|---|---|
| A | Any signed-in hub user, by address only (not in the navigation), only when the mode is not live; in live mode the address shows "can't find that page" | Most restrictive that still serves developers and reviewers; no navigation setting change |
| B | Same, but listed in the navigation under Care | Changes the F-010 FR-006 navigation setting |
| C | Available in every mode | Synthetic content could appear in a live environment |

**Recommended default: A**. **Applied** in FR-045, Story 7 sc. 3, SC-012.
**If you choose B**: FR-045 adds a navigation item and the F-010 FR-006 setting changes. **If C**: FR-045 drops
the live-mode rule; not recommended.

## Q3 — Does F-050 save list views?

**Why it matters**: The brief lists "saved list views" in the work record family, but saving personal views is
FS-RPT-06 ("personal filters and charts"), already carried by F-027, and F-013 FR-011 keeps the place for it.
Building it here would add data and behaviour, which the brief puts out of scope.

| Option | Answer | Implications |
|---|---|---|
| A | F-050 provides the menu's look and place only; F-027 fills it; not shown until then | No new data; matches F-013 FR-011 |
| B | F-050 builds saving of views per user | New stored data and doors; ADR; overlaps F-027 |

**Recommended default: A**. **Applied** in FR-031, Story 4 sc. 9, Out of scope.
**If you choose B**: new FRs for storing views, a data-model change and an ADR; F-027's scope shrinks.

## Q4 — How is the comfortable or compact density chosen and kept?

**Why it matters**: Storing a per-user preference would be new data. The brief does not say who chooses.

| Option | Answer | Implications |
|---|---|---|
| A | Comfortable by default; each user may switch to compact from the user menu; kept for the session on that browser; no personal data | Same pattern as F-010 FR-023's navigation choice; nothing stored by the hub |
| B | A client setting picks one density for everyone | No user choice |
| C | Kept per user across sessions in the hub | New stored preference; FE-11 user preferences; more scope |

**Recommended default: A**. **Applied** in FR-008, Story 1 sc. 8, Key Entities.
**If you choose B**: FR-008 becomes a setting and the menu item is dropped. **If C**: a stored preference and a door.

## Q5 — What does the Ctrl-K command bar search and create in this feature?

**Why it matters**: The brief asks for "a Ctrl-K command bar for search and quick create". F-010 FR-029 searches
page names only and leaves record search to F-028; F-013 adds "Go to record", record actions (FR-044) and
quick create (FR-021).

| Option | Answer | Implications |
|---|---|---|
| A | Bring together what merged features register: allowed pages, "Go to record" and record actions, allowed quick create actions; record search arrives with F-028 | No new search behaviour or door |
| B | Add record search over people and organisations now, using F-014's list search | New behaviour in the shell; overlaps F-028 |

**Recommended default: A**. **Applied** in FR-020, Story 6 sc. 1, Out of scope.
**If you choose B**: a new FR for record search in the bar, with ring-fencing tests; F-028's scope changes.

assumed=5 open=0
