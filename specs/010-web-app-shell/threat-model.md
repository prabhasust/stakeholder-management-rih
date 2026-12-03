# Threat model (D04): Web App Shell (F-010)

**Status**: draft for the security lead at G3. Labels: **Proposal** for every control; **Inferred** for every
threat (reasoned, not observed). Method: STRIDE per element, LINDDUN for the new data flows.

## 1. Elements and trust boundaries

F-004's boundaries TB1 to TB6 stand (`specs/004-sign-in-with-entra/threat-model.md`). F-010 adds or changes:

| ID | Element or flow | Boundary |
|---|---|---|
| E1 | Shell in the browser (frame, navigation, menus, palette, messages) | inside the browser |
| E2 | `GET /api/me` 1.1.0: role identifiers, environment mode, `no_hub_role` refusal; called at sign-in, on window focus at most once a minute and after a 401/403 | TB2 browser ↔ backend (changed) |
| E3 | Environment profile 1.1.0 → web build (`shell`, `mode`) and → backend (`hubGroupRoles`) | TB7 profile → build (new) |
| E4 | Teams entry values in the address (`host`, `theme`, `page`) | TB8 Teams host or any link → web app (new) |
| E5 | Browser marks (`localStorage`, `sessionStorage`) | inside the browser |
| E6 | Shell answer-key generator and the identity seed change | TB6 generator input (changed) |

## 2. STRIDE

| # | Element | STRIDE | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|---|
| T-01 | E1 | Elevation | A user opens an item's address that their roles do not allow and sees the item's content | The shell shows only the `refused` page; the shell is never the access control: business data comes only from backend calls that F-006 and later features check (FR-007, FE-14). F-010 adds no business endpoint | e2e: each seeded role opens every refused address → `refused` text, no other page content; pass if 0 failures. Contract: `bff-me.openapi.yaml` declares no business operation |
| T-02 | E1 | Information disclosure | A refused or not-found page reveals that a record exists | Page kind depends only on the item path and the user's roles, never on the remainder of the address and never on a backend call (FR-030, FR-013) | e2e: `/stakeholders/<id>` for two ids (one taken from the records seed, one random) gives byte-identical page text; pass if identical |
| T-03 | E1 | Tampering (injection) | A display name or a profile text holds markup and runs as HTML | Every value is rendered as React text; no `dangerouslySetInnerHTML` (FE-20, FE-24); NFR-SEC-D08 | Component test with name `<img src=x onerror=alert(1)>` and the same in `privacyNotice`: text shown literally, no `img` element; pass if no element created |
| T-04 | E1 | Information disclosure | The shell shows the UPN, object id or group ids | The shell components receive a view type with `displayName` and `roles` only (`ShellUserView`); the full `SignedInUser` never reaches a component | Component test: rendered text of every page contains none of `userPrincipalName`, `objectId`, any `groupIds` value; pass if absent |
| T-05 | E2 | Elevation | An account in a hub group that grants no role (board reader) opens the shell | Backend step 9: `no_hub_role` → 403 (ADR-F010-01) | Unit: `decideAuthOutcome` with board-reader groups → `no_hub_role`; integration: board-reader seeded account → 403 and the web app shows F-004's not-allowed page; pass if 403 and no shell |
| T-06 | E2 | Information disclosure | The 403 body tells an attacker why (e.g. "no role") | Body is the same for every `not_allowed` reason; reason in log only | Contract test: `no_hub_role` and `no_hub_group` replies are equal apart from `requestId`; pass if equal |
| T-07 | E2/E3 | Tampering | A profile maps a group to a role it should not, or omits a hub group | Loader refuses a profile whose `hubGroupRoles` does not list each hub group exactly once; generator check compares the fixture mapping with FS §2.2 persona rows; mapping changes are profile changes reviewed by a person (human-owned `environments/`) | Loader tests: missing, duplicate and extra group → start refused with a plain message; generator test: mismatch → generation stops; pass if refused/stopped |
| T-08 | E3 | Tampering (CSS injection) | A token override in the profile adds a CSS rule or loads an outside resource | Schema `$defs/tokenOverrides` (additionalProperties false): every colour token must match `^#[0-9A-Fa-f]{6}$` and every other token has its own strict pattern, so `url(...)`, functions, `; { } < >` and any other value are refused; values are set with `style.setProperty` per property, never by writing a style sheet text; CSP (F-011) allows no outside host | Schema test `environment-profile-tokens.test.ts` against `$defs/tokenOverrides`: every one of the 14 colour tokens accepts `#0A1B2c` and refuses each of `url(https://x)`, `url(data:image/png;base64,AAAA)`, `red`, `#FFF`, `#GGGGGG`, `#12345678`, `rgb(0,0,0)`, `var(--x)`, ` #123456` and `red;}body{display:none`; the non-colour tokens refuse any value with `url(`, `(`, `;`, `{`, `}`, `<` or `>`; an undeclared token name is refused. Pass if every refusal is reported by the schema validator and the hex value is accepted; fail if any listed value is accepted |
| T-09 | E3 | Information disclosure | The web build copies a secret or group id into the bundle | `pickWebSettings` copies an allow-list (`mode`, `identity.trustedIssuer`, `webClientId`, `backendScope`, sign-in and session numbers, `shell`); `hubGroupIds`, `hubGroupRoles`, connector settings are never copied | Unit: picked settings have exactly the allow-listed keys; build test: the built bundle contains no hub group id from the fixture profile; pass if none found |
| T-10 | E3 | Spoofing (marker) | A wrong mode setting hides the SIMULATED DATA marker over synthetic data | Fail-safe rule (data-model.md 1.4): hidden only when both web and backend modes are exactly `live`; profile rule: `simulatedDataMarker` true outside live; no live profile exists in this build (FR-011) | Unit: every row of the marker table; e2e: simulated, sandbox, missing and unrecognised modes show the marker on every page kind; pass if shown in all and hidden only for (live, live) |
| T-11 | E4 | Tampering / open redirect | `page=` or `host=` in the address sends the user elsewhere or injects a path | `page` is looked up in the catalogue; anything else is ignored; it is never used as a URL; `theme` and `host` accept fixed values only | Unit: `page=https://x`, `page=../admin`, `theme=<script>` → ignored, Home shown; pass if no navigation outside the app and no unknown value stored |
| T-12 | E4 | Elevation | A deep link to a refused item opens it | A deep link goes through the same route decision as any address | e2e: deep link `page=admin` as SRIH Engager → `refused`; pass if refused |
| T-13 | E5 | Information disclosure | A second user on the same browser sees the first user's name, roles or navigation choice | All shell state is in memory or `sessionStorage` and is cleared at sign-out and time-out; `localStorage` holds only `srih.privacyNoticeSeen=yes` | e2e: user A signs out, user B signs in → no A name, roles or collapse choice; storage check: `localStorage` has only that key; pass if so |
| T-14 | E1 | Denial of service | The page area faults and the user is stuck with a blank page | `PageErrorBoundary` contains the fault to the page area; Header, navigation, footer, marker stay usable (FR-014) | Component test: a page that throws → `page_fault` text, navigation still works; pass if so |
| T-15 | E1 | Repudiation | — | Not applicable: the shell performs no business action; sign-in log is F-004's | — |
| T-16 | E1 | Information disclosure | Sign-out on a shared device leaves identity on screen when the backend is down | FR-012: with no backend answer the whole shell is replaced; no stale name, role or navigation is shown | e2e: backend down after sign-in, next page move → `hub-unavailable`, no name in the DOM; pass if absent |
| T-17 | E6 | Information disclosure | The answer key is loaded into the hub | No product code names `answer-key/` (source scan test); the web build output contains no answer-key entry id; dependency-cruiser rule proposed to the tech lead | Test scans `apps/`, `services/`, `connectors/` and `dist/`; pass if no match |
| T-19 | E1 | Tampering (clickjacking) | Another site frames the shell and tricks a signed-in user into clicking | The shell may be framed only by Microsoft Teams hosts and nowhere else: the response for the shell's pages carries `Content-Security-Policy: frame-ancestors <the Teams host list>`, set by the hosting profile (F-011). Until F-011, F-010's local preview server sets the same header from one constant (`FRAME_ANCESTORS`, `apps/web/vite.config.ts`), so the test runs now. No `*`, no `http:`, no `'self'` only. The exact host list is DG-15 | e2e `shell-headers.spec.ts`: `GET /` and a deep path on the preview server → header present, `frame-ancestors` lists only the DG-15 hosts; a page on another origin embedding the shell in an `iframe` is blocked (frame does not load). Pass if the header is present on both responses and the outside frame is blocked; fail if the header is missing, holds `*`, or the outside frame loads. F-011 repeats the header test against the hosted site |
| T-20 | E1 | Tampering / information disclosure (link) | The Help link in the footer is used to reach back to the hub window (reverse tabnabbing) or leaks the hub address in a referrer | Help opens with `target="_blank"` and `rel="noopener noreferrer"`. In the UST profile the Help value is a placeholder (`status: placeholder`), so the shell shows it as **text only** with the "Placeholder" label and no link; only a `client_value` address becomes an `<a href>` (`https://` only, by schema). Nothing is ever rendered as markup (FR-022) | Component test `Footer.test.tsx`: (1) UST fixture (`placeholder`): `footer-help` holds the text and has no `href`, with the "Placeholder" label beside it; (2) fixture with `client_value`: `footer-help` is an `<a>` whose `href` equals the value and whose `rel` contains both `noopener` and `noreferrer`; (3) value `<b>x</b>` creates no `b` element. Pass if all three hold; fail if a placeholder renders as a link or `rel` lacks either token |
| T-21 | E2 | Denial of service | Many users behind one shared address push `/api/me` calls over the per-address limit (120 a minute) and are all refused with 429 | Call pattern: at sign-in, on window focus at most once in 60 seconds, after a 401/403; never on a page move; after a 429 only on **Try again** and after `Retry-After` | Unit `use-shell-session.test.ts` with a fake clock and request log: 20 page moves → 0 calls; three focus events within 60 s → 1 call; a focus event at 61 s → 1 more call; a 403 on another call → 1 confirming call; a 429 → no call until Try again. Pass if the counts match; fail if any page move calls `/api/me` |
| T-18 | E6 | Tampering | The changed seed is used before a person reviews it | F-004's seed review check (`seed-review-check.ts`) refuses the GEN-004 seed until its review record exists and matches | Existing F-004 test; plus: loading the new seed without the record → refused; pass if refused |

## 3. Privacy threats (LINDDUN) for the new data flows

New personal data flows: the user's own display name and role names (backend → browser, shown to that user);
display names of invented accounts in the answer key (test material). The privacy-notice mark holds no
personal data.

| # | LINDDUN | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| P-01 | Linkability | Role names plus name on a shared screen let an onlooker link a person to a role | Only the user's own name and roles; the user menu shows roles only when opened | Component test: role names are not in the DOM until the menu opens; pass if absent |
| P-02 | Identifiability | The privacy-notice mark identifies who used the browser | The mark is the constant `yes`; no id, no time | Unit: stored value equals `yes`; pass if exactly that |
| P-03 | Non-compliance | Notice not shown on first use (NFR-PRV-06; candidate REG-003) | Notice shown when the mark is absent; footer link on every page | e2e: fresh browser → notice; second sign-in → no notice; footer link on every page kind; pass if all |
| P-04 | Disclosure of information | Answer-key names are real people | Names come from F-048's invented lists through F-004's generator; screened against the test list only (manifest decision 5); the seed review record by a person (plan DG-11) | F-004 name checks; the review record; pass if the record says every name is invented |
| P-05 | Unawareness | Users do not know what the hub captures | Notice text is a client setting (OI-03); placeholder marked in the UST profile | e2e: placeholder label shown beside the notice text in the UST profile; pass if shown |
| P-06 | Detectability | Refused page timing or text shows that a record exists | Same as T-02 | Same as T-02 |

## 4. Residual risks

| Risk | Why it stays | Owner | Revisit |
|---|---|---|---|
| A user who edits browser memory can unhide navigation items | The shell is not the control (FR-007); nothing behind an item exists in F-010, and later endpoints are checked server-side | Security lead | F-006 |
| Teams theme change shows only after reload | No Teams library in F-010 (DG-06) | Product owner | F-018 |
| Privacy notice not seen by a second user on a shared browser | Q5 default (per browser) | Product owner | G2 Q5 review |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/010-web-app-shell/spec.md` | G2-approved | `f8d8e959c8ae` |
| `governance/standards/security-standard.md` | 2.7.0 | `4b287bcff04c` |
| `governance/standards/frontend-standard.md` | 2.7.0 | `b8e12203c5c5` |
| `specs/004-sign-in-with-entra/plan.md` | F-004 | `bf37ec6834ed` |
