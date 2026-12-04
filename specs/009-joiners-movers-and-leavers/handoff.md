# F-009 hand-off for people

**Needs input.** This file lists what a person runs or decides for F-009. Nothing here was run by an agent.
The sandbox section is TS-F009-SBX-01 (T049). The hand-off list for G5 is at the end (T060).

## 1. Sandbox run (TS-F009-SBX-01; FR-018, NFR-INT-11, SIM-DAT-10)

**Who:** a person with access to the UST sandbox tenant (Evo-Sim). **Mode:** sandbox. An agent never signs in to a
tenant and never sets a connector to `live` (AGENTS.md).

**Why:** the mocks apply a copy of the access rules. They are early warning, never proof. Evidence that the real
directory and the real services enforce a joiner, mover or leaver change comes from this run (FR-018, NFR-INT-11).

### 1.1 Before you start

1. **DEC-F009-08 is closed first** (plan, decisions): a person confirms against Microsoft's documentation that the
   Graph `members` and `users/{id}` reads with `$select=id,accountEnabled` return what CON-01's copies say
   (`connectors/entra-directory/README.md`). Do not run the sandbox until it is recorded.
2. A person has placed the sandbox environment profile in `environments/` with `directoryPickup` and `jobControl`
   (DEC-F009-07). Start from `tests/fixtures/environment-profiles/sandbox.json`; the agent did not edit
   `environments/`.
3. The pick-up group ids in the profile are the Evo-Sim tenant's groups, and F-008's support group is **not** among
   them (Q7; the profile loader refuses it).
4. The Graph permission register lists only the scopes CON-01 already holds (P-04; `check_graph_scopes.py` reports
   no new scope).

### 1.2 What to run

Use the same scenario meaning as simulated mode (FR-018: one expected result in both modes). The expected results
come from the answer key, `data/synthetic/answer-key/access-change-answer-key.json`, by item id.

| Row | Steps (in the sandbox tenant, as a directory administrator) | Expected result (answer key) | Time to measure |
|---|---|---|---|
| **IT-02** joiner | Take a sandbox account that is active and in no hub group. Sign in and ask `/api/me`. Add it to a hub group. | Before: "not allowed" (403). After the pick-up: signed in, with the roles, scopes and clearance its groups grant and nothing more (as CHG-SIM-003 `expectedAfterHour`). A token issued before the change is refused once as `not_signed_in` (`token_predates_change`); a new sign-in succeeds | Change made → first response that reflects it: **≤ 1 hour** |
| **IT-03** mover | Move a hub account from the Network scope group to the Retail-facing scope group (and one the other way). | Records and documents of the old scope: 0 returned (list, search, direct link, documents). New scope: as CHG-SIM-004 and CHG-SIM-005 `expectedAfterHour`. Records and documents are not moved or changed | **≤ 1 hour** |
| **IT-04** leaver (removed) | Remove a hub account from every hub group; leave the account enabled. | Every request "not allowed" (403), 0 records (CHG-SIM-006) | **≤ 1 hour** |
| **IT-04** leaver (disabled) | Disable a hub account. | Every request `not_signed_in` (401, `account_disabled`); a new sign-in is refused by the identity service with no token (CHG-SIM-007) | **≤ 1 hour** |
| **IT-115** CON-01 contract | Run the checks of `tests/contract/con-01-contract.test.ts` and `tests/contract/con-01-member-accounts.test.ts` against the sandbox tenant in `sandbox` mode (`connectors/entra-directory/README.md`, Modes). In this build those files run against the identity mock only. | Both reads (`listGroupMemberAccounts`, `getUserAccount`) match the contract; the support group is refused before any call; the request id reaches the tenant as `client-request-id` | — |

Record for each row: the time the change was made in the tenant, the time of the first response that reflects it,
the response status and problem type, and the backend's log line (ids only: no names, addresses or tokens).

### 1.3 Rows with no sandbox result in this build

**IT-24, IT-36 and IT-74** (elevation) have **no sandbox result in this build**: the privileged access tool (SYS-012)
has `sandbox: none` in the integration catalogue, so these are proved in simulated mode only. Owner: the product
owner, through **F-036**. Evidence that the real services enforce them comes from the client's Test environment
(NFR-INT-11).

## 2. Hand-off list for G5

Filled in by T060.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/009-joiners-movers-and-leavers/spec.md` (FR-018, Stories 1 to 3) | working tree | see G5 pack |
| `specs/009-joiners-movers-and-leavers/plan.md` (DEC-F009-07, DEC-F009-08, touchpoints) | working tree | see G5 pack |
| `data/synthetic/answer-key/access-change-answer-key.json` | pack 2.5.0 | see G5 pack |
