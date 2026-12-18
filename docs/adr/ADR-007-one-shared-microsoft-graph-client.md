# ADR-007 — One shared Microsoft Graph client under the Microsoft 365 connectors

**Needs input.** This ADR is a proposal. Nothing is built, and the dependency rule it needs is a file only a person may change.

- **Status:** Proposed by the coordinator agent on 18 Dec 2026, at the product owner's request. Not accepted. The tech lead decides it at a G3 change request. The security lead must also agree, because the HTTP and TLS code for every Microsoft 365 call would then sit in one place.
- **Requirements driving it:** CF-04 (connectors are independent), CF-06 (delegated identity), CF-08 (one error taxonomy), CF-10 (timeout, retry, circuit breaker), CF-13 (parity), NFR-001 and NFR-INT-09 (TLS 1.2 or higher, checked replies), and the readable-code standard (one place for one job).

## Context

**Source (code, observed 18 Dec 2026).** Six connectors reach Microsoft 365 and Entra ID through Microsoft Graph v1.0:

| Connector | Product | Its own Graph client |
|---|---|---|
| CON-01 `entra-directory` | Entra ID | `directory-connector.ts`, `service-token.ts` |
| CON-02 `outlook-mail` | Outlook mail | `graph-client.ts`, 203 lines |
| CON-03 `outlook-calendar` | Outlook calendar | `graph-client.ts`, 217 lines |
| CON-05 `document-store` | SharePoint | `graph-client.ts`, 179 lines |
| CON-06 `onenote-notes` | OneNote | `graph-client.ts`, 208 lines |
| CON-07 `excel-workbooks` | Excel | `graph-client.ts`, 210 lines |

The five `graph-client.ts` files total 1,017 lines. Each one has the same parts:
- `GraphRequest` and `GraphReply` types;
- `queryString` and `parseJson` helpers;
- a `GraphClient` class that sends one request on `node:https` with TLS 1.2 or higher, the caller's token and `client-request-id`, and caps the reply size;
- a `checkReply` function that checks the body against the connector's OpenAPI contract with Ajv.

The files say why the copies exist. The calendar client is "a copy of the mail connector's client (one connector may not import another)". The mail client is "a copy of the document store connector's client (F-007), cut down to what mail needs".

**Source (rule).** `.dependency-cruiser.cjs`, rule `connectors-are-independent` (CF-04): a connector may import only its own folder and `connectors/shared/`. `connectors/README.md` says "Vendor SDK imports and backend-specific adapters belong outside this framework", meaning outside `connectors/shared/`. So no folder today can hold Graph-specific code that two connectors share.

**Source (code).** The copies already differ in ways that matter:

| Difference | Where | Deliberate? |
|---|---|---|
| Methods allowed | mail and OneNote: `GET` only. Calendar: `GET`, `POST`, `PATCH`, `DELETE` (for its change-notification subscriptions). Excel: `GET`, `PUT`, `POST`, `PATCH`, no `DELETE`. Document store: all five | Yes: each connector's own FR (for example FR-002 mail reads only, FR-020 OneNote reads only) |
| Address pinning | mail, calendar, OneNote and Excel refuse any address outside the configured origin. The document store also accepts any absolute `https://` address (monitor and download addresses) | Yes for the document store (Graph returns those addresses on another host). Assumption: the others are pinned on purpose |
| Reachability check | `canConnect` (TLS handshake only, sends nothing) is in mail, calendar, OneNote and Excel, not in the document store | Assumption: added after F-007 and not carried back |
| Reply ceiling | mail: 4 MiB attachment as base64 plus 64 KiB; document store: 4 MiB plus 64 KiB; OneNote: page HTML cut at a ceiling | Yes: per product |
| Extra headers | mail sends `Prefer: IdType="ImmutableId"` | Yes: mail only |
| Contract check | calendar adds `checkSchema` to check one event inside a page | Yes: calendar only |

**Inferred.** The copies are drifting. A fix to one, such as the `canConnect` reachability check, has to be found and repeated in up to four others. A reviewer has to read five near-identical files to confirm that the TLS and token handling are the same everywhere. The next Microsoft 365 connector (Teams, SYS-003) would make a sixth copy.

## Options considered

- **A. Keep one copy per connector (today).**
  - For: no change. Each connector can be read alone, and CF-04 stays as written.
  - Against: about 1,000 lines of repeated transport code, drift already visible, a sixth copy coming, and five places to review for one security property.
- **B. Put the Graph client in `connectors/shared/`.**
  - For: needs no change to the dependency rule.
  - Against: breaks the README's line that the shared framework holds no backend-specific code. The framework would then be Graph-aware for every connector, including the non-Microsoft ones (SaaS, data warehouse, public feeds).
- **C. A new folder `connectors/microsoft-graph/`: transport only, used by the Microsoft 365 connectors, named as an exception in the dependency rule.**
  - For: one place for TLS, the token header, `client-request-id`, the reply ceiling, the error mapping and the contract check. `connectors/shared/` stays vendor-neutral. The exception is narrow and visible in one rule.
  - Against: a person must change `.dependency-cruiser.cjs`, which is human-owned. It moves the code of five connectors that have already been reviewed. A defect in the shared client would reach all six connectors at once.
- **D. The Microsoft Graph SDK (`@microsoft/microsoft-graph-client`).**
  - Against: a new dependency. The connectors would still need their own contract checks, error mapping and method limits. It is also a larger surface to review than about 200 lines the team owns.
  - Not proposed.

## Decision (proposal)

**PROPOSAL: C.** `connectors/microsoft-graph/` holds only what the five copies share. Each Microsoft 365 connector keeps everything that makes it different, and passes it to the shared client as settings it cannot widen:

- **Shared:** sending one request over TLS 1.2 or higher with the configured certificate authority; the `authorization` and `client-request-id` headers; the simulated-mode token-kind header; the timeout; the reply ceiling (a setting, no default); `canConnect`; mapping a transport failure to `unavailable`, `timeout` or `bad_data` (CF-08); and checking a body against a contract file that the connector names.
- **Stays in each connector:**
  - the methods it may send, as a fixed list it passes in; the shared client refuses any other;
  - whether absolute addresses on another host are allowed (`false` unless the connector says so; only the document store does);
  - extra headers such as mail's `Prefer`;
  - its contract file, its scopes, mapping, retry, circuit breaker and rate limit (CF-03, CF-07, CF-10);
  - its mock.
- **The rule change (for a person):** in `connectors-are-independent`, allow the Microsoft 365 connectors, and only those, to import `connectors/microsoft-graph/`. Name the six folders, so a new connector gets access only when its own pull request adds it. The exact change is in the pull request text, for a person to apply.

## Consequences

- **Security (Inferred):** the TLS, token and address handling is reviewed once instead of five times. A defect there reaches all six connectors at once, so the shared client needs its own tests for each guard: refused method, address outside the origin, reply over the ceiling, and a TLS version below 1.2.
- **Permissions:** no change. Scopes stay per connector and per entry in `graph-permission-register.yaml`. The shared client holds no scope and gets no token by itself; the caller passes one in (CF-06).
- **Parity (CF-13):** each connector's existing contract and mock tests must still pass unchanged. That is the proof that the move changed nothing a caller can see.
- **Cost:** none to run. Build effort is one feature-sized change.
- **Run:** none. Mode, mocks and the catalogue are unchanged.

## How it would be done (proposal)

1. A person approves this ADR at a G3 change request and changes the dependency rule.
2. Build `connectors/microsoft-graph/` test-first from the shared parts of the mail client, with the guard tests above.
3. Move one connector at a time, one commit each, running that connector's contract and mock tests after each move: mail, calendar, OneNote, Excel, then the document store (the most different, last).
4. Decide separately whether the document store should gain `canConnect` like the other four. That is a behaviour change, so it gets its own task and test.
5. CON-01 (Entra directory) uses an application token and a different request shape. Leave it out of the first pass, and reconsider it once the five connectors are moved.

## Reversal

Copy the shared client back into each connector's folder and remove the exception from the dependency rule. No data, setting or contract changes either way.

## Open questions

- OQ-1: who owns the carrier feature for this change? No feature in `features.yml` names it today. [NEEDS CLARIFICATION: carrier feature]
- OQ-2: should it land before Teams (SYS-003) gets a connector, so Teams does not become a sixth copy?

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `governance/standards/connector-framework-standard.md` | as on `chore/sdd-factory-setup` | `9ec22835bc2e` |
| `.dependency-cruiser.cjs` | as on `chore/sdd-factory-setup` | `0896476c1943` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `d3ee08d550c9` |
| `connectors/README.md` | as on `chore/sdd-factory-setup` | `2fbd7fbd8b79` |
| `connectors/outlook-mail/graph-client.ts` | as on `chore/sdd-factory-setup` | `f7fd7ee03ff4` |
| `connectors/outlook-calendar/graph-client.ts` | as on `chore/sdd-factory-setup` | `10a8d6e4442d` |
| `connectors/onenote-notes/graph-client.ts` | as on `chore/sdd-factory-setup` | `7499363509bc` |
| `connectors/excel-workbooks/graph-client.ts` | as on `chore/sdd-factory-setup` | `1736ebb760e0` |
| `connectors/document-store/graph-client.ts` | as on `chore/sdd-factory-setup` | `82c23bac9cef` |
