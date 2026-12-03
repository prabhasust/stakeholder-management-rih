# Data model: Web App Shell (F-010)

**Feature**: `specs/010-web-app-shell/spec.md` (`f8d8e959c8ae`) | **Plan**: [plan.md](./plan.md)

Labels: **Source** (with ID), **Assumption**, **Proposal**. The shell stores no business record and no
personal data (P20). Every entity below is either a setting, a value the backend returns for the current
sign-in, a browser-side mark, or test material. Names are spelled the same way in `plan.md` and `contracts/`.

## 1. Fixed values (from the baseline, not settings)

### 1.1 Hub role identifier (`HubRoleId`) and display label (`HubRoleLabel`)

**Source**: FS §2.2 @ v1.5 (names); F-006 role identifiers (plan feedback 1, item 5); decision D1. Roles are
stored, sent and compared only by `HubRoleId`. The FS §2.2 name is the `HubRoleLabel`, used only for display
(user menu, refused message, "Placeholder" screens) and held in one table, `HUB_ROLE_LABELS`, in the web app. Exactly
these nine pairs, in this order (the order used wherever a list of roles is shown or stored):

| # | `HubRoleId` | `HubRoleLabel` (FS §2.2 name) |
|---|---|---|
| 1 | `engager` | `SRIH Engager` |
| 2 | `relationship_owner` | `SRIH Relationship Owner` |
| 3 | `se_lead` | `SRIH S&E Lead` |
| 4 | `approver` | `SRIH Approver` |
| 5 | `data_steward` | `SRIH Data Steward` |
| 6 | `executive` | `SRIH Executive` |
| 7 | `hub_administrator` | `SRIH Hub Administrator` |
| 8 | `compliance_reviewer` | `SRIH Compliance Reviewer` |
| 9 | `support_admin` | `SRIH Support Admin (UST)` |

"Board report reader" is a persona with no role (D1) and is never a `HubRoleId`. Wherever the rest of this file
or `plan.md` still says "role name" for a stored or sent value, it means `HubRoleId`; text shown to a person is
the `HubRoleLabel`. A test compares each label with its FS §2.2 cell.

### 1.2 Navigation catalogue (`NavigationCatalogueItem`)

**Source**: FS §9.3 @ v1.5. Fixed in code (`apps/web/src/shared/shell/navigation-catalogue.ts`); its order is
the order shown.

| `groupKey` | Group title | `itemKey` | Item title (page title) | `path` |
|---|---|---|---|---|
| `my-work` | My work | `home` | Home | `/` |
| `my-work` | My work | `capture-inbox` | Capture inbox | `/capture-inbox` |
| `my-work` | My work | `my-commitments` | My commitments | `/my-commitments` |
| `relationships` | Relationships | `stakeholders` | Stakeholders | `/stakeholders` |
| `relationships` | Relationships | `organisations` | Organisations | `/organisations` |
| `relationships` | Relationships | `priority-map` | Priority map | `/priority-map` |
| `engagement` | Engagement | `interactions` | Interactions | `/interactions` |
| `engagement` | Engagement | `issues` | Issues | `/issues` |
| `engagement` | Engagement | `positions` | Positions | `/positions` |
| `engagement` | Engagement | `risks` | Risks | `/risks` |
| `engagement` | Engagement | `accountability` | Accountability | `/accountability` |
| `insight` | Insight | `dashboards` | Dashboards | `/dashboards` |
| `insight` | Insight | `briefings` | Briefings | `/briefings` |
| `care` | Care | `data-quality` | Data quality | `/data-quality` |
| `care` | Care | `admin` | Admin | `/admin` |

Each item also has `built: boolean` in the catalogue. In F-010 only `home` is `true` (Q4 default); a later
feature sets its item to `true` when its screen exists. A `built: false` item opens the not-ready-yet page.

### 1.3 Shell page kind (`ShellPageKind`)

What the page area shows. One value per page shown; used by the shell, the tests and `contracts/shell-ui.md`.

| `ShellPageKind` | When | Text (FR) |
|---|---|---|
| `home` | Path `/` | Title "Home"; empty state (Story 1 scenario 5) |
| `not_ready_yet` | Allowed item with `built: false` | "This part of the hub is not ready yet. Go to Home." (FR-008) |
| `refused` | Path at or under an item the roles do not allow | FR-030 message (section 4) |
| `not_found` | Any other path, and any path under an allowed item that has no screen | "We can't find that page. Check the address or go to Home." (FR-013) |
| `page_fault` | A fault while the page content renders | "Something went wrong on this page. Try again, or go to Home." (FR-014) |

`hub_unavailable` is not a page kind: when the backend does not answer, the whole shell is replaced (FR-012).

### 1.4 Environment mode (`EnvironmentMode`)

`simulated` | `sandbox` | `live` (**Source**: NFR-INT-05; F-004 profile `mode`). In the web settings the value
is `environmentMode: string | null`, copied unchecked from the profile, so a missing or unknown value reaches
the marker rule as-is (R-06).

**Marker rule** (`isSimulatedDataMarkerShown(webMode, backendMode)`): hidden only when `webMode === "live"`
and (`backendMode` is not yet known, or `backendMode === "live"`). Every other combination shows the marker.

| `webMode` | `backendMode` | Marker |
|---|---|---|
| `simulated` | any | Shown |
| `sandbox` | any | Shown |
| `null` (missing) or unrecognised (e.g. `"Live"`, `42`) | any | Shown |
| `live` | not yet known (sign-in pages) | Hidden |
| `live` | `live` | Hidden |
| `live` | `simulated` or `sandbox` | Shown (disagreement fails safe) |

## 2. Settings (environment profile 1.1.0)

Contract: [`contracts/environment-profile.schema.json`](./contracts/environment-profile.schema.json). It is
F-004's schema 1.0.0 with the additions below; nothing in 1.0.0 is removed or redefined.

### 2.1 Group-to-role mapping (`identity.hubGroupRoles`)

Read by the backend only. Never copied to the browser.

| Field | Type | Rule |
|---|---|---|
| `groupId` | string 1–64 | Must be one of `identity.hubGroupIds`; each hub group id appears exactly once (loader check) |
| `roles` | `HubRoleId[]`, 0–9, unique | Empty means the group grants no role (the board-reader group, D1) |

A signed-in account's roles are the union of `roles` over its hub groups, in `HubRoleId` order. An account
whose union is empty is refused (`403 not_allowed`, logged reason `no_hub_role`). F-006 takes ownership of this
setting (D2) and extends the **same** setting, not a second one (DG-02, decided: accept): each entry later gains
optional sibling fields for the group's scopes and clearance (a minor schema version), and `rolesHeldBy` gets
`scopesHeldBy` and `clearanceHeldBy` beside it, reading the same entries. `groupId` and `roles` as defined here
do not change.

### 2.2 Shell settings (`shell`)

Copied by the build into the web settings (they hold no group id, no secret, nothing about a person).

| Field | Type | Notes |
|---|---|---|
| `appName` | `ContentValue` | Shown in the Header and the browser tab title |
| `logo` | `{ path: string, altText: ContentValue, status }` | `path` is a same-origin path under `/assets/`; no external address (FE-21, FE-25) |
| `help` | `ContentValue` | Help address; `https://` and a simulation domain in the UST profile |
| `supportContact` | `ContentValue` | Shown as text |
| `privacyNotice` | `ContentValue` | Plain text, shown as text (FE-20); paragraphs split on blank lines |
| `acknowledgementOfCountry` | `ContentValue` | Plain text |
| `navigation` | `NavigationSettingRow[]`, exactly 15 | One row per catalogue item, in catalogue order |
| `theme` | `{ light?, dark?, contrast? }` each a `TokenOverrides` | Optional; any token not given keeps its package value |

`ContentValue` = `{ value: string (1–2000), status: "placeholder" | "client_value" }`. In the UST profile every
`status` is `placeholder` and the shell shows the word "Placeholder" beside the value (FR-022, Story 7
scenario 4). No real contact, address or domain is used (SYN-SAF-06; simulation domains only).

`NavigationSettingRow` = `{ itemKey: NavigationItemKey, roles: HubRoleId[] (1–9, unique) }`. The default rows
are the FR-006 table (shown here by display label; the setting holds the identifier of section 1.1):

| `itemKey` | `roles` |
|---|---|
| `home` | all nine |
| `capture-inbox` | SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead |
| `my-commitments`, `stakeholders`, `organisations`, `priority-map`, `interactions`, `issues`, `positions`, `risks`, `accountability`, `dashboards`, `briefings` | the six business reader roles: SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead, SRIH Approver, SRIH Data Steward, SRIH Executive |
| `data-quality` | SRIH Data Steward, SRIH S&E Lead |
| `admin` | SRIH Hub Administrator |

**Allowed items** for a user = catalogue items whose row's `roles` share at least one role with the user's
roles (union, FR-005). A group with no allowed item is not shown.

### 2.3 Design tokens (`DesignTokenSet`)

Package: `packages/design-tokens/` (new shared module). Contract:
[`contracts/design-tokens.schema.json`](./contracts/design-tokens.schema.json).

Token names (**Source**: FS §9.2; FR-017): `color.brand.primary`, `color.brand.dark`, `color.brand.onPrimary`,
`color.surface`, `color.surface.alt`, `color.text`, `color.text.muted`, `color.link`, `color.status.good`,
`color.status.steady`, `color.status.cooling`, `color.status.risk`, `color.alert.overdue`, `color.ai`,
`font.family`, `font.size.body`, `radius.card`, `space.unit`, `button.primary.case`.

**Profile overrides** (`shell.theme.<set>`, schema `$defs/tokenOverrides`): the 14 colour tokens accept only
`#RRGGBB` (`^#[0-9A-Fa-f]{6}$`); `url(...)`, named colours, `rgb(...)`, `var(...)` and every other value are
refused. The other five tokens have strict patterns: `font.family` letters, digits, space, comma, hyphen and
apostrophe only; `font.size.body` `14px` to `16px`; `radius.card` one or two digits and `px`; `space.unit` exactly
`8px`; `button.primary.case` exactly `uppercase`. An undeclared token name is refused (threat T-08).

Each token has, per value set (`light`, `dark`, `contrast`): `value` and `placeholder: true` (FR-018). CSS
custom property name: dots become hyphens, prefixed `--` (`--color-brand-primary`). Constraints from FS §9.2:
`font.size.body` 14–16 px; `space.unit` 8 px; `button.primary.case` `uppercase`; `font.family` falls back to
`"Segoe UI"`.

**Token pairs** (`TokenPair`, `packages/design-tokens/token-pairs.ts`): `{ foreground, background, kind }` with
`kind` `text` (≥ 4.5:1) or `large-text-or-interface` (≥ 3:1). Pairs the shell uses: `color.text` /
`color.surface`; `color.text` / `color.surface.alt`; `color.text.muted` / `color.surface`; `color.text.muted` /
`color.surface.alt`; `color.link` / `color.surface`; `color.brand.onPrimary` / `color.brand.primary`;
`color.brand.onPrimary` / `color.brand.dark`; focus outline `color.text` / `color.surface` (interface);
focus outline `color.brand.onPrimary` / `color.brand.primary` (interface).

**Contrast report** (`ContrastReport`, [`contracts/contrast-report.schema.json`](./contracts/contrast-report.schema.json)):
one row per pair per value set: `set`, `foreground`, `background`, `kind`, `ratio` (2 decimals), `required`,
`passes`; plus `buttonBackgroundToken` (`color.brand.primary` or `color.brand.dark`, FR-019).

## 3. Values for the current sign-in

### 3.1 Signed-in user (`SignedInUser`, `GET /api/me` 1.1.0)

Contract: [`contracts/bff-me.openapi.yaml`](./contracts/bff-me.openapi.yaml). F-004's fields are unchanged;
two are added.

| Field | Shown by the shell? | Notes |
|---|---|---|
| `objectId`, `tenantId`, `userPrincipalName`, `groupIds`, `hubGroupIds` | **Never** (FR-004) | F-004 fields, kept for F-004's tests |
| `displayName` | Yes: Header and user menu, as text | `general-personal`, the user's own name only |
| `simulated` | No (no longer read) | F-004 meaning unchanged |
| `roles` (new) | Yes: user menu, as `HubRoleLabel` | `HubRoleId[]`, 1–9, unique, `HubRoleId` order |
| `environmentMode` (new) | Marker rule input | `EnvironmentMode` |

Held in memory by the web app for the session only; cleared at sign-out and time-out.

### 3.2 Shell session state (web app memory)

`ShellSession` = `{ user: SignedInUser, allowedItemKeys: NavigationItemKey[], host: "browser" | "teams",
theme: "default" | "dark" | "contrast" }`. Derived from `GET /api/me`, which the web app calls at sign-in, then
at most once in 60 seconds when the window regains focus, and once more after a 401 or 403 on a later call; never
on a page move (`plan.md` "Web app design", Opening). `ShellSession` also holds `lastAnswerAt` (time of the last
answer) to apply the 60-second rule. Nothing else is fetched.

### 3.3 Browser marks (no personal data)

| Mark | Storage | Key | Values | Lifetime |
|---|---|---|---|---|
| Privacy-notice mark | `localStorage` | `srih.privacyNoticeSeen` | `yes` | Until the browser's site data is cleared (Q5) |
| Navigation collapse choice | `sessionStorage` | `srih.navigationCollapsed` | `yes` / `no` | Session; cleared at sign-out |
| Teams host and theme | `sessionStorage` | `srih.host`, `srih.teamsTheme` | `teams`; `default`/`dark`/`contrast` | Session; cleared at sign-out |

## 4. Messages (exact text)

**Source**: spec Story 2 scenario 4, Story 6, FR-008, FR-012 to FR-016, FR-030; G2 note 2. Held in
`apps/web/src/shared/shell/shell-messages.ts`. Year 8 level checked by a named reviewer at G5 (R-14).

| Situation | Text | Action |
|---|---|---|
| Hub unavailable | "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes." | **Try again** |
| Not found | "We can't find that page. Check the address or go to Home." | Link **Go to Home** |
| Page fault | "Something went wrong on this page. Try again, or go to Home." | **Try again**; link **Go to Home** |
| Not ready yet | "This part of the hub is not ready yet. Go to Home." | Link **Go to Home** |
| Home empty state | "There is nothing on your Home page yet. Go to a page in the menu." **Proposal** (S1 content is OI-04) | Link **Open the menu** at phone width; otherwise focus moves to the navigation |
| Refused, one role | "You can't open this page with your current access. It needs the role {role}. Ask your hub administrator." | Link **Go to Home** |
| Refused, several roles (G2 note 2) | "You can't open this page with your current access. It needs one of these roles: {role 1}, {role 2} or {role 3}. Ask your hub administrator." | Link **Go to Home** |
| Privacy notice | Text from `shell.privacyNotice` | **I understand** |

The refused text depends only on the item's setting row, never on the rest of the address, so it is the same
for an address that holds a record identifier and one that does not (FR-030).

## 5. Test material (never loaded into the hub)

### 5.1 Shell answer key (`ShellAnswerKey`)

File: `data/synthetic/answer-key/shell-answer-key.json`. Contract:
[`contracts/shell-answer-key.schema.json`](./contracts/shell-answer-key.schema.json). Produced only by
`npm run generate` (R-11).

| Field | Notes |
|---|---|
| `packId`, `packVersion` | Pack 2.3.0 |
| `seedName` | `sys-001` (SYS-001 identity seed it is checked against) |
| `profileId`, `navigationSettingSha256` | The fixture profile and the hash of its canonical `shell.navigation` |
| `entries[]` | One per Evo-Sim and Gov-Sim user in the identity seed |

`ShellAnswerKeyEntry`:

| Field | Rule |
|---|---|
| `itemId` | `DIR-USER-nnn` of the seed |
| `accountKind` | F-004 kind: `hub_user_active`, `no_hub_group`, `disabled_leaver`, `gov_sim_mailbox` |
| `expectedOutcome` | `shell_shown`, `not_allowed` (no hub group, or no hub role), `not_signed_in` (disabled, other tenant) |
| `displayName` | The seed's display name when `shell_shown`; `null` otherwise |
| `roleIds` | `HubRoleId[]` when `shell_shown` (≥ 1); `[]` otherwise |
| `roleLabels` | The matching `HubRoleLabel` (FS §2.2 name) for each `roleIds` entry, same order; `[]` otherwise |
| `navigationItems` | Allowed `itemKey`s in catalogue order when `shell_shown`; `[]` otherwise |
| `seededBackends` | `["SYS-001"]` |
| `tests` | `[{testId, expectedResult}]`: `SHELL-SIGN-IN-<itemId>` for every entry (SYN-KEY-06) |

### 5.2 Identity seed changes (FR-026)

**Proposal** (DG-03, DG-04): `data/synthetic/config/directory.json` personas gain `fsRoleRow` (FS §2.2 row, or
`null`); `regulatory-manager` holds `relationship-owner` instead of `engager`. Coverage after the change
(**Inferred** from the configuration; checked by a generator check at build):

| Need (FR-026) | Account(s) |
|---|---|
| Only SRIH Engager | engager accounts 9–20 (and storyline accounts holding engager) |
| Only SRIH Relationship Owner | storyline `regulatory-manager` (new membership) |
| Only each of the other seven roles | the S&E lead, approver, data steward, executive, hub administrator, compliance reviewer and UST support administrator persona accounts |
| Two or more roles | engager accounts 1–8 (Engager and Relationship Owner) |
| No hub group | storyline `connections-manager` |
| Board-reader group (no role) | the two board-report-reader persona accounts |
| Disabled leaver | storyline `major-projects-lead` |

A new generator check (`shell-coverage`) stops generation if any row above has no active account.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `specs/004-sign-in-with-entra/data-model.md` | F-004 | `a42a1d787c0a` |
| `specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml` | 1.0.0 | `2a506a7c8a3e` |
| `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` | 1.0.0 | `e6deb7bba32c` |
| `data/synthetic/config/directory.json` | 1.0.0 | `32a93a5f4370` |
