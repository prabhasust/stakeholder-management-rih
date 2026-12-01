# Test strategy (D07): Azure Hosting as Code (F-011)

## Levels and suites

| Level | Suite | Runs | Counts as evidence for |
|---|---|---|---|
| Unit: profile check and describe step | `npm run test` (`tests/unit/`) | Every change, no tenant, no Bicep CLI | The check's results and messages; parameters built from a profile |
| Structural: compiled hosting description | `npm run test:infra` (`tests/infra/`) | Every change, in the proposed CI job `infra`; needs the Bicep CLI, no tenant | What the description declares (resources, rules, grants, tags) |
| Residency and secrets scan | `check_residency.py`; Gitleaks | Every change | No region outside Australia and no secret in `infra/` |
| Sandbox | S-01 to S-10 (`research.md` R-13) | Run by a person in the UST subscriptions before G6 | How Azure actually behaves: TLS, reachability, scale to zero, alerts, recovery. **Only these count as evidence for network reachability and platform behaviour** (NFR-INT-11 applied to hosting) |

No connector, access-rule, AI or accessibility level applies (no connector, record surface, AI or
interface in this feature).

## Test-first rule and naming

Every test below is written and seen to fail before the code that makes it pass (P10). Test names
start with the test ID and the requirement ID, for example
`TS-02 FR-006 refuses every region in the residency list in every region field`.

## Test data

- Synthetic profiles in `tests/fixtures/f011/`: one valid *UST internal*, one valid *client*, and one
  file per broken rule. Profiles hold named references only, never an identifier-shaped value
  (that would trip FR-025). The values behind the references are synthetic and live only in
  references files under `tests/fixtures/f011/references/`, which the profile check never reads; the
  identifiers there use the all-zero synthetic form (`00000000-0000-0000-0000-00000000000n`), and
  mailbox and host values use the reserved `example.invalid` domain, never a real one.
- **No fixture holds a region outside Australia.** TS-02 reads `NON_AUSTRALIAN_REGIONS` from
  `governance/scripts/check_residency.py` at test time and builds each broken profile in memory
  (research R-11).
- Secret-shaped test values are built in memory by joining parts, so no file holds a value that the
  write hook or Gitleaks would treat as a secret.

## Tests

Pass and fail are what a caller observes: the check's result, its reasons and printed text, or what the
compiled description declares.

| ID | Requirement / scenario | Given / when | Pass | Fail |
|---|---|---|---|---|
| TS-01 | FR-006; Story 1 sc 1 | Valid profile with each of the four regions as primary | `accepted` | Any other result |
| TS-02 | FR-006, SC-001; Story 1 sc 2 | Each region in the residency list, in each region field (environment primary, recovery, every `resourceRegions` key, mock hub primary and recovery) | `refused`, `region-not-australian`, field and value printed, allowed list shown | Accepted, or field missing from the reason |
| TS-03 | FR-006; Story 1 sc 3 | No primary, or no recovery, region | `refused`, `region-missing` naming the field | Accepted |
| TS-04 | FR-007; Story 1 sc 4 | Each secret shape (R-10) in a free-text field | `refused`, `secret-value`; output (text and `--json`) does not contain the value | Accepted, or value appears in output |
| TS-05 | FR-008, SC-006; Story 1 sc 5 | Kind `client` with `mockHub` | `refused`, `simulation-in-client-profile` | Accepted |
| TS-06 | FR-008, SC-006; Story 1 sc 6, 11 | Kind `ust-internal` without `synthetic-only`; with type `Production` named `LIVE-1`; with type `Production` named `SIM-DEV` | `refused`, `synthetic-statement-missing` / `production-in-ust-internal` naming `/environments/n/type` | Accepted, or refusal depends on the name |
| TS-07 | FR-027, SC-006; Story 1 sc 13 | Kind `client` missing `UAT` and `Production` | `refused`, `environment-type-missing` naming both types | Accepted, or one type not named |
| TS-08 | FR-004; Story 1 sc 8 | Unknown field; missing required field | `refused`, `field-unknown` / `field-missing` naming the field | Accepted |
| TS-09 | FR-025; Story 1 sc 14 | Literal (non-`ref:`) value in `tenant`, a `subscription`, an access group, an alert recipient, a deploying identity, the entry point host name | `refused`, `literal-in-reference-field` naming the field; value not in output | Accepted, or value printed |
| TS-10 | FR-003; Story 1 sc 10 | Mock hub missing each FR-003 field in turn (`securityReaders` and `recoveryResourceNames` included), and all at once | `refused`, one `field-missing` per field | Any field not named |
| TS-11 | FR-009, D-20; Story 1 sc 7 | Two environments with the same `keyVault` name; an environment and the hub with the same `logStore` name; an environment whose `recoveryResourceNames.keyVault` equals its own `resourceNames.keyVault` | `refused`, `resource-name-shared` with `field` and `otherField` naming both | Accepted |
| TS-12 | FR-010; Story 1 sc 9 | No `monthlyAmount`; empty `alertRecipients`, for an environment and for the hub | `refused`, `budget-missing` / `alert-recipient-missing` | Accepted |
| TS-13 | FR-013, D-05; Story 1 sc 12 | Kind `client` with `service-restricted`; kind `ust-internal` with `service-restricted` | Client `refused`, `posture-not-private` naming environment and field; UST `accepted` | Either wrong |
| TS-14 | FR-025, SC-008; Story 1 sc 14; R-10 (normative) | A GUID, a mailbox address and a mail-domain value in a free-text field (`tags.owner`); and, as the negative case, owner and cost-centre text near the shapes (`Platform Operations`, `CC-1234`, `Ops & Finance`) | The three shapes `refused`, `identifier-shaped-value`, none of the values in output; the three labels `accepted` | A shape accepted, a value printed, or a label refused |
| TS-15 | FR-025, D-11; Story 1 sc 15 | Kind `client` with a literal `securityEventDestination` | `refused`, `literal-in-reference-field`; value not printed | Accepted |
| TS-16 | FR-005; Story 1 sc 16 | Placeholders plus one broken rule | `refused`; reason listed; every placeholder listed | `not-ready-to-deploy`, or placeholders missing |
| TS-17 | FR-020, SC-004; Story 4 sc 1–3 | The proposed UST profile; then the same with the 12 placeholders replaced by synthetic values | First `not-ready-to-deploy`, exactly 12 placeholders, zero reasons; then `accepted`. Also: `status` `proposed`, kind `ust-internal`, SIM-DEV *Development*, SIM-INT *Test*, SIM-DEMO *UAT*, one mock hub serving all three | Any other count or result |
| TS-18 | FR-004 | The published schema | Uses only the ADR-004 keyword subset; every property has a `description` | Other keyword, or a property without description |
| TS-19 | PF-01 | A 256 KiB synthetic profile | Check finishes in under 5 s | Slower |
| TS-20 | FR-001; Story 2 sc 1 | Describe SIM-DEV from the UST fixture | Every value in `parameters.json` equals a profile, references or artefacts value; tags hold the five keys | Any value from elsewhere |
| TS-21 | FR-001, FR-002, SC-002; Story 2 sc 3 | Describe from the UST fixture and the client fixture | Same `template.json` bytes (unit level: same template path); parameters differ only in profile values; no code file changed | Different template, or a non-profile difference |
| TS-22 | FR-008, AZ-14; Story 2 sc 3 | Describe for the client fixture; target `mock-hub` for the client fixture | No `mockHubLink` in parameters; `mock-hub` target refused, exit 1, nothing written | Hub link present, or target accepted |
| TS-23 | FR-022; Story 4 sc 6 | Run the existing local start test with no `environments/` folder and no profile | Ready within five minutes, as before | Fails or reads a profile |
| TS-24 | FR-002, SC-003; Story 2 sc 2 | Search `infra/*.bicep`, `infra/modules/*.bicep`, `scripts/hosting/*.ts` for region codes, GUIDs, numbers used as budgets, resource names from any fixture, owner or cost-centre text, `ref:` names | Zero matches (schema and check files excluded, FR-002) | Any match |
| TS-25 | FR-009; Story 2 sc 4 | Compiled environment template | Every resource is created in the environment's own resource group; no resource ID points at another environment; hub resources referenced only through `mockHubLink` | Any cross-environment resource |
| TS-26 | FR-011; Story 3 sc 1 | Container app settings in the compiled template | Every secret setting is a key vault reference with the component's identity; no plain value named or shaped as a secret or connection string | Any plain secret or connection string |
| TS-27 | FR-011; Story 3 sc 2 | Compiled mock hub template | One mock key secret in the hub vault; each G-07 grant scoped to that secret, not the vault | Grant at vault scope, or a second copy of the key |
| TS-28 | FR-012, SC-005; Story 3 sc 3 | Compiled environment template with the entry point enabled (second pass, TS-44) | Exactly one public IP and one Application Gateway; every container app has external ingress false; background service no ingress | Any other count |
| TS-29 | FR-012; Story 3 sc 4 | Compiled Application Gateway | Minimum protocol TLS 1.2; back-ends over HTTPS; no rewrite rule touching `Content-Security-Policy`; no store setting that disables encryption at rest | Any of these false |
| TS-30 | FR-013; Story 3 sc 5 | Compiled NSGs, private DNS zones and private endpoints for each posture and kind | Allowed rules equal the route list for that posture; last rule deny-all both directions; private posture has key vault and registry private endpoints and public access disabled; the number of zones and private endpoints equals plan "Private DNS zones and private endpoints, by kind" (UST service-restricted 3 and 2; UST private 4 and 4; client 3 and 2; hub 0 and 0, or 2 and 2 when private); one default-domain zone per environment | Any extra rule, missing deny or a different count |
| TS-31 | FR-017, NFR-AVL-12, D-20 | Describe with `--recovery` in place of the primary | Same template; only the region parameters and the three recovery names (resource group, key vault, registry) differ; no secret and no certificate in the description | Template differs, or any other parameter differs |
| TS-32 | FR-018, FR-016, D-16; Story 3 sc 11 | Compiled role assignments | Reader on the resource group only to `readers` group principals; Log Analytics Reader on the log store only to `securityReaders` group principals; no assignment to `elevation` groups; no write role to any group; none to a user | Any write role to a group or any user principal, or a `securityReaders` assignment wider than the log store |
| TS-33 | FR-021, D-01; Story 4 sc 5 | Compiled mock hub template | No public IP; environment internal with public network access disabled; connection approvals only for `servedEnvironments` | Any public route or extra approval |
| TS-34 | FR-026, D-12; Story 3 sc 12 | Compiled environment and hub templates | Each deploying identity's grants scoped to its own resource group; the role-assignment condition limits assignable roles to exactly Key Vault Secrets User, AcrPull, Reader and Log Analytics Reader | Any wider scope or any other assignable role |
| TS-35 | FR-026, D-10; Story 3 sc 12 | Compiled environment template | Makes no role assignment on any mock hub resource; G-07 exists only in the hub template | Grant in the environment template |
| TS-36 | FR-014, SC-005, D-13; Story 3 sc 6 | Tag check on the compiled templates, against the exempt-type list in plan "Tag check" | Every resource whose type is not on the exempt list carries `owner`, `environment`, `cost-centre`, `feature`, `core-or-client` from the `tags` parameter; the check names any such resource lacking one (tested with a deliberately untagged test template); every resource of an exempt type is on the list (role assignments, diagnostic settings, budgets, private endpoint connection approvals, vault secrets, child resources); an untagged resource of an unlisted type fails | An untagged resource of an unlisted type not named, or a listed type absent from the list |
| TS-37 | FR-015, SC-005, D-19; Story 3 sc 7 | Compiled budget | One budget per environment and hub, in AUD, amount from the profile, one notification at 70 on forecast cost and one at 90 on actual cost, to the resolved recipients | Other count, currency, thresholds or basis |
| TS-38 | FR-015; Story 3 sc 8 | Compiled container apps | Min replicas 0 and a cron rule from `workingHours` for every non-*Production* environment and the hub; no cron rule for *Production* | Otherwise |
| TS-39 | FR-016, D-15, D-23; Story 3 sc 9 | Compiled diagnostics and workspace | Every resource that supports diagnostics sends to its own workspace; the workspace retention equals `logStoreRetentionDays` from the profile; UST security-event destination is that workspace; client destination is passed to the components as a setting; the hosting declares nothing for CON-13 (F-008's) | Any shared or missing destination, or a retention that differs |
| TS-40 | FR-017; Story 3 sc 10 | Compiled container apps | Liveness and readiness probes on `/health` for each component and the hub | Missing probe |
| TS-41 | FR-019; Story 2 sc 5, 6 | Compiled templates | No resource type for storage accounts, databases, caches, queues or AI services; mock hub only in the hub template | Any present |
| TS-42 | FR-023, SC-007; Story 4 sc 8 | `scripts/hosting/*.ts`, `scripts/check-profile.ts` | No call to `az`, no network module import; `--out` inside the repository refused | Any present |
| TS-43 | FR-016, D-08 | Kind `ust-internal` with `securityEventDestination` naming another environment's log store | `refused`, `log-store-mismatch` | Accepted |
| TS-44 | FR-012, PD-10 | Describe `SIM-DEV` with the references file lacking `importedCertificates`; then with `SIM-DEV` listed; an `importedCertificates` entry that names no environment | First: no Application Gateway, no public IP and no entry point role assignment in the parameters or template output, and the line `CERTIFICATE PENDING: SIM-DEV`; second: exactly one gateway, one public IP and G-03; third: exit 1, nothing written | A gateway before the certificate is imported, or no pending line |
| TS-45 | FR-015, D-17; Story 1 sc 17 | Hub hours that miss a served environment's day; start later; end earlier; a different time zone; and equal hours | Each of the first four `refused`, `hub-hours-not-covering` with `field` the hub's `workingHours` and `otherField` the served environment's; equal hours `accepted` | Any of the four accepted, or equal hours refused |
| TS-46 | FR-009, FR-004, D-18, D-21; Story 1 sc 18 | Two environments named alike; an environment with the hub's name; `servedEnvironments` naming one environment twice; `schemaVersion` `1.1.0`; repeated access groups; two environments of one type in a `client` profile | The first three `refused` (`environment-name-duplicate`, `served-environment-duplicate`) naming both fields; `1.1.0` `refused` as `value-not-allowed`; repeated groups and two same-type environments not refused for those reasons | A duplicate accepted, or a repeated group or same-type pair refused |
| TS-47 | FR-018, FR-026, D-12 | Describe from the UST and the client fixtures | `parameters.json` has `deployingIdentityKind` `ServicePrincipal` for every environment and the hub; no role assignment in the compiled templates names a user principal type | Any other kind, or a user principal |

## Coverage and exclusions

Every FR-001 to FR-027 and SC-001 to SC-008 has a test above (TS-01 to TS-47), except FR-024 (cost model:
reviewed by the cost owner at G3, on quantities; unit prices follow, PD-01). FR-016's last sentence in the
G2 text (sending events to CON-13) is no longer a requirement of this feature (D-23), so it has no test. Excluded from automated tests, and covered only by sandbox checks S-01 to S-10
run by a person: real TLS handshakes, real reachability, real scale-to-zero, real alert delivery, real
recovery. A structural test proves what is declared, not what Azure does (NFR-INT-11 principle).

## Sign-off

| Level | Signed off by | Gate |
|---|---|---|
| Unit and structural | Tech lead (code owner review) | G5 |
| Sandbox S-01 to S-10 | UST platform owner (product owner under WVR-001), security lead for S-02 to S-05 | G6 |
| Cost model | Cost owner | G3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1, 2026-12-01 | `9847645c67e2` |
| `governance/scripts/check_residency.py` | Unversioned | `fa376728b677` |
| `.claude/hooks/guard_content.py` | Unversioned | `bd84078372f9` |
