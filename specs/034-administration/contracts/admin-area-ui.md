# UI contract: the admin area (S18) and the access-report page (F-034)

**Ready for review (G3).** This file says what each page shows, what it calls, its words, and the roles, names and test ids that tests and assistive technology rely on.

- **Building blocks:** pages are built only from F-013's building blocks (`apps/web/src/shared/records/`: `RecordList`, `RecordForm`, `InPlaceField`, `useSave`, `ListPager`, `StatusBar`, `ActionBar`) and F-050's components (`StatusChip`, `Card`, `Tile`, `Tabs`, `Icon`, `EmptyState`, `ErrorState`, `LoadingState`). There is no second list, form or problem-message design (FR-030, constitution P3).
- **Problem words:** F-013's `problemMessage(kind, context)` (`apps/web/src/shared/records/problem-messages.ts`).
- **Theme:** colours and spacing are design tokens only (`packages/design-tokens/`).
- **Visible check:** screens are checked by screenshot at 1440×900 and 390×844 against the theme target before G5 (DEC-F034-19).

## 1. Where the pages are

| Page | Path | Navigation item (CR-07) | Shown to | Address opened without the role |
|---|---|---|---|---|
| Admin area | `/admin`, sections at `/admin/reference-lists`, `/admin/settings`, `/admin/usage`, `/admin/success-measures` | "Admin", group Care, `itemKey: admin`, `built: true` | `hub_administrator` (profile `shell.navigation`, F-006 FR-007) | F-010's `RefusedPage` ("You can't open this page with your current access. It needs the role SRIH Hub Administrator. Ask your hub administrator."); no admin door is called (FR-015) |
| Access report | `/access-report` | "Access report", group Care, `itemKey: access-report`, `built: true` | `compliance_reviewer` only (FR-036) | the same `RefusedPage`, naming SRIH Compliance Reviewer |

The admin area opens on Reference lists. Sections are `Tabs` (`role="tablist"`), in this order:
1. Reference lists
2. Settings
3. Usage
4. Success measures
5. AI field modes: shown only when a feature registers it through `registerAdminSection` (`apps/web/src/features/admin/admin-section-registry.ts`, new shared module). Nothing registers it in F-034, so it is not shown (FR-031).

## 2. Reference lists section

- **Choosing a list:** a list picker offers the nine lists of `data-model.md` §1. The three CR-03 lists are offered only once their tables exist: the picker reads which lists the door accepts.
- **The table** (`RecordList`) shows every value, active and retired, in set order, with only the columns FS §5.2 gives that list. State is a `StatusChip`: "Active" (icon `check`) or "Retired" (icon `archive`), in words and an icon, never by colour alone.
- **Actions per value:**
  - **Rename**;
  - **Edit details**: description, side, parent, live from release, internal only, as the list has them;
  - **Move up** and **Move down**, only on `role`, `status-rating` and `sentiment`;
  - **Retire** or **Reinstate**.
- **Add value** opens a `RecordForm` with the list's fields. It is hidden on `status-rating`; instead the words "This scale has exactly four values." are shown.
- **Before sending,** the browser checks:
  - the name is 1 to 200 characters after trimming;
  - no other value of the list has the name, ignoring case. A retired match gives "A retired value has this name. Reinstate it instead."
- **Mapping a server refusal to words** (`data-model.md` §7):

| `field` | Words beside the field |
|---|---|
| `name` | "Another value in this list already has this name." or the retired-match words |
| `parent` / `parentGroup` | "Choose a parent from this list that is not this value or one of the values under it." |
| `active` | "This is the last active value in this list." or "This is the last active role on the {side} side. Every link needs one." |
| `list` | "This scale has exactly four values." |
| `values` | "The list changed while you were ordering it. Reload and try again." |

- **Writes:** each write goes through `useSave`: one Idempotency-Key per action, `If-Match` from the value's `version`, the input kept on screen when a save fails, and "Saved" only on a 2xx (FR-018).
- **Live region:** after a change, the status bar says "Saved. Users see the change on their next pick list."

## 3. Settings section

- **The list:** one `Card` per setting from `GET /api/v1/admin/settings`, in catalogue order, grouped:
  - Review and data quality;
  - Notification defaults;
  - Success-measure targets;
  - Lists and AI;
  - Read only.
- **Each card shows:**
  - the name;
  - the current value with its unit;
  - "What it does": the description;
  - "Started from": the FS default;
  - for a notification default, "Users can mute this: Yes/No".
- **The editor follows the kind:**
  - number kinds: whole number input with min and max;
  - `channel`: radio group of the allowed values. Words: "Teams", "Email", "Teams and email", "Weekly digest", "Daily Teams summary", "None". "None" is not offered for Risk escalated;
  - `day-and-time`: day select and time input, labelled "Canberra time";
  - `list` of days: up to 5 number inputs;
  - `list` of text: up to 5 text areas;
  - `fixed-text`: one text area, replaced as a whole;
  - `on-off`: switch, saved through `PUT /api/v1/ai/switch` for `ai.enabled`.
- **Before sending,** the browser checks the definition's kind and limits. The words say what to change, for example "Enter a whole number of days from 1 to 365." A server `field: value` refusal shows the same words.
- **Read-only settings** show their reason in words: "Changed only with the access settings", or "Changed in Reference lists".
- **"Cannot be read" settings** show the words "This setting cannot be read. It has been reported for support." with no value and no editor.

## 4. Usage section

- **Week:** one week, current week first. **Previous week** and **Next week** buttons; Next is disabled on the current week, Previous on `earliestWeek`. The heading reads "Week of Monday 23 November 2026 (Canberra time)".
- **Tiles** (`Tile`, figures only):
  - "{N} of {M} pilot users active"
  - "Captures"
  - "Confirmations"
  - "AI suggestions made"
  - "Accepted", "Edited", "Rejected"
  - "{x} accepted (including edited)"
- **Empty week:** when `hasActivity` is false, every tile shows 0 and the page says "No activity recorded for this week."
- **What is never shown:** a name, a record, a link to a record, or a split by scope, sensitivity, organisation or person (FR-020).

## 5. Success measures section

- **Rows:** six rows in the order Capture rate, Six-week question, Briefing time, Commitments, AI trust, Use.
- **Each row shows:**
  - Target: number with unit, or the fixed text;
  - Value;
  - Period;
  - "Measured in FS-…";
  - Status: a `StatusChip` with "Met" (icon `check`), "Not met" (icon `close`) or "Not measured yet" (icon `clock`).
- **Reason words:**
  - "Not measured yet. Measured by F-018 when it is built." (names the feature);
  - "No data for this period";
  - "No result entered yet".
- **AI trust** shows its two parts on their own lines: "AI lines that carry a source" and "Permission tests".
- **Change target** opens the matching setting editor (§3) in place.
- **Enter result** (Six-week question, Permission tests) opens a form with:
  - Met / Not met (radio);
  - Date of the check (not after today);
  - Who checked (1 to 200 characters);
  - Note (0 to 1,000 characters).

  The row then shows "Last checked {date} by {who}: {Met|Not met}".

## 6. Access-report page

- **Period:** "From" and "To" date-time inputs and **Show report**. The request is `GET /bff/v1/security/access-report?from&to&pageSize=50` through the shared client (CR-07).
- **Table:** a `RecordList` table with the columns of `data-model.md` §10, oldest submission first. **Next page** and **Previous page** use `nextPageToken` and a kept stack of earlier tokens.
- **F-008's 400 refusals,** shown beside the period:

| F-008 refusal | Words |
|---|---|
| `outside_retention` | "Choose a start date within the retention period." |
| `from_after_to` | "The start must be before the end." |
| `not_a_date` | "Enter a date and time." |

- **Empty period:** "No access report entries for this period."
- **No export control** (A-07).

## 7. Accessibility and keyboard (FR-030, FR-036; WCAG 2.1 AA)

- Every action above is a button or link reachable by Tab, with visible focus (F-050 focus token).
- Move up and Move down keep focus on the moved value.
- Every form field has a label. Errors are tied to their field with `aria-describedby` and announced in the status bar's live region.
- States are in words and an icon. Colour is never the only signal (FS §9.2).

## 8. Test ids

`admin-area`, `admin-tab-{reference-lists|settings|usage|success-measures}`, `admin-list-picker`, `admin-value-row-{id}`, `admin-add-value`, `admin-move-up-{id}`, `admin-move-down-{id}`, `admin-retire-{id}`, `admin-reinstate-{id}`, `admin-setting-{key}`, `admin-usage-week`, `admin-usage-tile-{figure}`, `admin-measure-{id}`, `admin-enter-result-{measure}`, `access-report`, `access-report-from`, `access-report-to`, `access-report-row-{requestId}`.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `specs/013-record-screens-framework/contracts/record-door-conventions.md` | merged F-013 | `40440ee1ef3a` |
| `specs/050-design-system-and-modern/contracts/design-system-ui.md` | merged F-050 | `da6be9776590` |
